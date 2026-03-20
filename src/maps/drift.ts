import type { SchemaResult } from '../scanners/schema/detector.js';
import type { WorkflowResult } from '../scanners/workflows/detector.js';
import type { DependencyGraphResult } from '../scanners/dependencies/graph.js';
import type { PurityResult } from '../scanners/purity/classifier.js';

const SNAKE_CASE = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;
const CAMEL_CASE = /^[a-z][a-zA-Z0-9]*$/;

/**
 * Detect schema naming convention drift.
 * Checks field names against adopted naming pattern (camelCase or snake_case).
 */
export function detectSchemaDrift(result: SchemaResult, adoptedPatterns: string[]): string[] {
  const findings: string[] = [];

  const namingPattern = adoptedPatterns.find((p) => p.startsWith('naming:'));
  if (!namingPattern) return findings;

  const convention = namingPattern.split(':')[1];

  for (const model of result.models) {
    for (const field of model.fields) {
      // Skip single-word names (valid in both conventions)
      if (!field.name.includes('_') && field.name === field.name.toLowerCase()) continue;
      if (field.name.length <= 2) continue;

      if (convention === 'camelCase' && SNAKE_CASE.test(field.name) && field.name.includes('_')) {
        findings.push(`${model.name}.${field.name} uses snake_case (expected camelCase)`);
      } else if (
        convention === 'snake_case' &&
        CAMEL_CASE.test(field.name) &&
        field.name !== field.name.toLowerCase()
      ) {
        findings.push(`${model.name}.${field.name} uses camelCase (expected snake_case)`);
      }
    }
  }

  return findings;
}

/**
 * Detect workflow drift: routes missing auth middleware when auth pattern is adopted.
 */
export function detectWorkflowDrift(result: WorkflowResult, adoptedPatterns: string[]): string[] {
  const findings: string[] = [];

  const hasAuthPattern = adoptedPatterns.includes('middleware:auth');
  if (!hasAuthPattern) return findings;

  for (const route of result.routes) {
    if (!route.hasAuth) {
      findings.push(`${route.method} ${route.path} has no auth middleware`);
    }
  }

  return findings;
}

/**
 * Detect dependency drift: modules with fan-out exceeding threshold.
 */
export function detectDependencyDrift(
  result: DependencyGraphResult,
  adoptedPatterns: string[],
): string[] {
  const findings: string[] = [];

  const fanOutPattern = adoptedPatterns.find((p) => p.startsWith('max-fan-out:'));
  const threshold = fanOutPattern ? parseInt(fanOutPattern.split(':')[1], 10) : 10;

  for (const entry of result.highFanOut) {
    if (entry.imports > threshold) {
      findings.push(`${entry.file} has ${entry.imports} imports (threshold: ${threshold})`);
    }
  }

  return findings;
}

/**
 * Detect purity drift: purity percentage dropping below baseline.
 */
export function detectPurityDrift(result: PurityResult, adoptedPatterns: string[]): string[] {
  const findings: string[] = [];

  const baselinePattern = adoptedPatterns.find((p) => p.startsWith('purity-baseline:'));
  if (!baselinePattern) return findings;

  const baseline = parseInt(baselinePattern.split(':')[1], 10);
  const current = result.summary.percentage;

  if (current < baseline) {
    findings.push(`Purity at ${current}% (baseline: ${baseline}%)`);
  }

  return findings;
}
