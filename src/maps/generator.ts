import type { PipelineResult } from '../pipeline/context.js';
import type { GeneratedFile } from '../output/generators/skills/shared.js';
import type { SchemaResult } from '../scanners/schema/detector.js';
import type { WorkflowResult } from '../scanners/workflows/detector.js';
import type { DependencyGraphResult } from '../scanners/dependencies/graph.js';
import type { PurityResult } from '../scanners/purity/classifier.js';
import { renderSchemaMap } from './schema-map.js';
import { renderWorkflowMap } from './workflow-map.js';
import { renderDependencyMap } from './dependency-map.js';
import { renderPurityMap } from './purity-map.js';

/**
 * Scanner name -> domain mapping for result extraction.
 */
const SCANNER_MAP: Record<string, string> = {
  'schema-detector': 'schema',
  'workflow-detector': 'workflow',
  'dependency-graph': 'dependency',
  'purity-classifier': 'purity',
};

/**
 * Generate all four map files from pipeline results.
 * Skips a map if its corresponding scanner result is missing.
 * Returns GeneratedFile[] with .claude/maps/{domain}-map.md paths.
 */
export function generateAllMaps(
  results: PipelineResult[],
  triggeredBy: string,
  adoptedPatterns: string[],
): GeneratedFile[] {
  const maps: GeneratedFile[] = [];

  // Extract results by scanner name
  const resultByDomain = new Map<string, PipelineResult>();
  for (const r of results) {
    const domain = SCANNER_MAP[r.scanner];
    if (domain) {
      resultByDomain.set(domain, r);
    }
  }

  // Schema map
  const schemaResult = resultByDomain.get('schema');
  if (schemaResult?.data) {
    const content = renderSchemaMap(
      schemaResult.data as SchemaResult,
      triggeredBy,
      adoptedPatterns,
    );
    maps.push({
      path: '.claude/maps/schema-map.md',
      content,
      description: 'Schema map with tables, fields, relationships, indexes',
    });
  }

  // Workflow map
  const workflowResult = resultByDomain.get('workflow');
  if (workflowResult?.data) {
    const content = renderWorkflowMap(
      workflowResult.data as WorkflowResult,
      triggeredBy,
      adoptedPatterns,
    );
    maps.push({
      path: '.claude/maps/workflow-map.md',
      content,
      description: 'Workflow map with routes, middleware, auth indicators',
    });
  }

  // Dependency map
  const depResult = resultByDomain.get('dependency');
  if (depResult?.data) {
    const content = renderDependencyMap(
      depResult.data as DependencyGraphResult,
      triggeredBy,
      adoptedPatterns,
    );
    maps.push({
      path: '.claude/maps/dependency-map.md',
      content,
      description: 'Dependency map with fan-in/out, circular deps, test coverage',
    });
  }

  // Purity map
  const purityResult = resultByDomain.get('purity');
  if (purityResult?.data) {
    const content = renderPurityMap(
      purityResult.data as PurityResult,
      triggeredBy,
      adoptedPatterns,
    );
    maps.push({
      path: '.claude/maps/purity-map.md',
      content,
      description: 'Purity map with effect categories and boundary crossings',
    });
  }

  return maps;
}
