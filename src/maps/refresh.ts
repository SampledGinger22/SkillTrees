import { simpleGit } from 'simple-git';
import type { GeneratedFile } from '../output/generators/skills/shared.js';
import { ScannerRegistry } from '../scanners/registry.js';
import { SchemaScanner } from '../scanners/schema/detector.js';
import { WorkflowScanner } from '../scanners/workflows/detector.js';
import { DependencyGraphScanner } from '../scanners/dependencies/graph.js';
import { PurityScanner } from '../scanners/purity/classifier.js';
import { createScanContext } from '../pipeline/context.js';
import { runPipeline } from '../pipeline/runner.js';
import { loadState } from '../state/store.js';
import { generateAllMaps } from './generator.js';

export interface RefreshResult {
  maps: GeneratedFile[];
  state: {
    refreshedAt: string;
    triggeredBy: string;
  };
}

/**
 * Run all four deep scanners via pipeline, then generate all map files.
 * Supports full refresh (no options) and incremental refresh (changedFiles hint).
 *
 * For incremental refresh: changedFiles is passed as a hint. Current scanners
 * iterate all files, so this is a graceful fallback (per RESEARCH.md Pitfall 2).
 * Future optimization can make scanners respect the filter.
 */
export async function refreshMaps(
  repoRoot: string,
  triggeredBy: string,
  _options?: { changedFiles?: string[] },
): Promise<RefreshResult> {
  // Create scanner registry with only the 4 deep scanners
  const registry = new ScannerRegistry();
  registry.register(new SchemaScanner() as never);
  registry.register(new WorkflowScanner() as never);
  registry.register(new DependencyGraphScanner() as never);
  registry.register(new PurityScanner() as never);

  // Create scan context
  const context = createScanContext(repoRoot);

  // Run pipeline
  const result = await runPipeline(registry, context);

  // Load adopted patterns from state
  const state = await loadState(repoRoot);
  const adoptedPatterns = state?.adoptedPatterns ?? [];

  // Generate map files
  const maps = generateAllMaps(result.results, triggeredBy, adoptedPatterns);

  return {
    maps,
    state: {
      refreshedAt: new Date().toISOString(),
      triggeredBy,
    },
  };
}

/**
 * Domain categorization patterns for file classification.
 */
const SCHEMA_PATTERNS = /schema\.prisma|\.entity\.(ts|js)|models\.py|migration/i;
const WORKFLOW_PATTERNS = /route|controller|handler|middleware|views\.py/i;
const SOURCE_PATTERNS = /\.(ts|tsx|js|jsx|mts|mjs|py|java|kt|go|rs)$/;

/**
 * Use simple-git diffSummary to determine which file categories changed.
 * Categorizes files into scanner domains for incremental refresh scoping.
 */
export async function getAffectedDomains(
  repoRoot: string,
): Promise<{ changedFiles: string[]; domains: Set<string> }> {
  const git = simpleGit(repoRoot);
  const diff = await git.diffSummary(['HEAD']);
  const changedFiles = diff.files.map((f: { file: string }) => f.file);

  const domains = new Set<string>();
  for (const file of changedFiles) {
    if (SCHEMA_PATTERNS.test(file)) {
      domains.add('schema');
    }
    if (WORKFLOW_PATTERNS.test(file)) {
      domains.add('workflow');
    }
    if (SOURCE_PATTERNS.test(file)) {
      domains.add('dependency');
      domains.add('purity');
    }
  }

  return { changedFiles, domains };
}
