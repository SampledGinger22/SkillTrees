import { buildMapFrontmatter } from './frontmatter.js';
import { detectDependencyDrift } from './drift.js';
import type { DependencyGraphResult } from '../scanners/dependencies/graph.js';

/**
 * Render a Claude-agent-optimized markdown dependency map from scanner results.
 * Cross-links: dependency -> purity (references effect classification of high-fan-in modules).
 */
export function renderDependencyMap(
  result: DependencyGraphResult,
  triggeredBy: string,
  adoptedPatterns: string[],
): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push(
    buildMapFrontmatter({
      domain: 'dependency',
      triggeredBy,
      scannerVersion: '1.0.0',
    }),
  );
  lines.push('');

  // Title
  lines.push('# Dependency Map');
  lines.push('');

  // High Fan-In table
  if (result.highFanIn.length > 0) {
    lines.push('## High Fan-In (Most Imported)');
    lines.push('');
    lines.push('| File | Importers | Transitive Consumers |');
    lines.push('|------|-----------|---------------------|');
    for (const entry of result.highFanIn) {
      const transitive = result.transitiveConsumers?.[entry.file];
      const transitiveStr = transitive ? transitive.join(', ') : '-';
      lines.push(`| ${entry.file} | ${entry.importers} | ${transitiveStr} |`);
    }
    lines.push('');
  }

  // High Fan-Out table
  if (result.highFanOut.length > 0) {
    lines.push('## High Fan-Out (Most Importing)');
    lines.push('');
    lines.push('| File | Imports |');
    lines.push('|------|---------|');
    for (const entry of result.highFanOut) {
      lines.push(`| ${entry.file} | ${entry.imports} |`);
    }
    lines.push('');
  }

  // Circular dependency warnings
  if (result.potentialCircular.length > 0) {
    lines.push('## Circular Dependencies');
    lines.push('');
    for (const [a, b] of result.potentialCircular) {
      lines.push(`- ${a} <-> ${b}`);
    }
    lines.push('');
  }

  // Test coverage section
  if (result.testCoverage) {
    const untested = Object.entries(result.testCoverage)
      .filter(([, hasCoverage]) => !hasCoverage)
      .map(([file]) => file);

    if (untested.length > 0) {
      lines.push('## Test Coverage');
      lines.push('');
      lines.push(`**Untested files (no test file found):**`);
      lines.push('');
      for (const file of untested) {
        lines.push(`- ${file}`);
      }
      lines.push('');
    }
  }

  // Cross-link to purity map
  lines.push('## Related Maps');
  lines.push('');
  lines.push(
    'For effect classifications of high-fan-in modules, see [purity-map.md](purity-map.md).',
  );
  lines.push('');

  // Drift section (conditional)
  const drift = detectDependencyDrift(result, adoptedPatterns);
  if (drift.length > 0) {
    lines.push('## Drift');
    lines.push('');
    for (const d of drift) {
      lines.push(`- ${d}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
