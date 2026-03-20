import { buildMapFrontmatter } from './frontmatter.js';
import { detectWorkflowDrift } from './drift.js';
import type { WorkflowResult, RouteInfo } from '../scanners/workflows/detector.js';

/**
 * Extract potential entity names from route handler/path for cross-linking to schema map.
 * Uses simple heuristics: path segments that look like entity names.
 */
function extractEntityHints(routes: RouteInfo[]): string[] {
  const hints = new Set<string>();
  for (const route of routes) {
    // Extract path segments that look like resource names
    const segments = route.path.split('/').filter((s) => s && !s.startsWith(':'));
    for (const seg of segments) {
      // Capitalize first letter to match model names
      const capitalized = seg.charAt(0).toUpperCase() + seg.slice(1);
      // Remove trailing 's' for basic pluralization
      const singular =
        capitalized.endsWith('s') && capitalized.length > 2
          ? capitalized.slice(0, -1)
          : capitalized;
      hints.add(singular);
    }
  }
  return Array.from(hints);
}

/**
 * Render a Claude-agent-optimized markdown workflow map from deepened scanner results.
 * Cross-links: workflow -> schema (references entities found in route paths).
 */
export function renderWorkflowMap(
  result: WorkflowResult,
  triggeredBy: string,
  adoptedPatterns: string[],
): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push(
    buildMapFrontmatter({
      domain: 'workflow',
      triggeredBy,
      scannerVersion: '1.0.0',
    }),
  );
  lines.push('');

  // Title
  lines.push('# Workflow Map');
  lines.push('');
  lines.push(`**Framework:** ${result.frameworkType}`);
  lines.push('');

  if (result.routes.length === 0) {
    lines.push('No routes detected.');
    lines.push('');
  } else {
    // Group routes by file
    const byFile = new Map<string, RouteInfo[]>();
    for (const route of result.routes) {
      const existing = byFile.get(route.file) ?? [];
      existing.push(route);
      byFile.set(route.file, existing);
    }

    for (const [file, routes] of byFile) {
      lines.push(`## ${file}`);
      lines.push('');

      for (const route of routes) {
        const middlewareStr =
          route.middleware && route.middleware.length > 0
            ? ` [${route.middleware.join(', ')}]`
            : '';
        const indicators: string[] = [];
        if (route.hasAuth) indicators.push('{auth}');
        if (route.hasValidation) indicators.push('{validated}');
        const indicatorStr = indicators.length > 0 ? ' ' + indicators.join(' ') : '';

        lines.push(
          `- \`${route.method} ${route.path}\` -> ${route.handler}${middlewareStr}${indicatorStr}`,
        );
      }
      lines.push('');
    }

    // Cross-links to schema map (directional: workflow -> schema)
    const entityHints = extractEntityHints(result.routes);
    if (entityHints.length > 0) {
      lines.push('## Related Maps');
      lines.push('');
      lines.push('Entity references detected in routes:');
      for (const entity of entityHints) {
        lines.push(`- See [schema-map.md#${entity}](schema-map.md#${entity})`);
      }
      lines.push('');
    }
  }

  // Drift section (conditional)
  const drift = detectWorkflowDrift(result, adoptedPatterns);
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
