import { buildMapFrontmatter } from './frontmatter.js';
import { detectSchemaDrift } from './drift.js';
import type { SchemaResult } from '../scanners/schema/detector.js';

/**
 * Render a Claude-agent-optimized markdown schema map from deepened scanner results.
 * Directional cross-linking: schema does NOT link to workflow (workflow -> schema only).
 */
export function renderSchemaMap(
  result: SchemaResult,
  triggeredBy: string,
  adoptedPatterns: string[],
): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push(
    buildMapFrontmatter({
      domain: 'schema',
      triggeredBy,
      scannerVersion: '1.0.0',
    }),
  );
  lines.push('');

  // Title
  lines.push('# Schema Map');
  lines.push('');
  lines.push(`**ORM:** ${result.orm}`);
  lines.push('');

  for (const model of result.models) {
    lines.push(`## ${model.name}`);
    lines.push('');

    // Fields table
    lines.push('### Fields');
    lines.push('');
    lines.push('| Name | Type | Nullable | Unique | Default |');
    lines.push('|------|------|----------|--------|---------|');
    for (const field of model.fields) {
      const nullable = field.nullable ? 'yes' : 'no';
      const unique = field.unique ? 'yes' : 'no';
      const defaultVal = field.defaultValue ?? '-';
      lines.push(`| ${field.name} | ${field.type} | ${nullable} | ${unique} | ${defaultVal} |`);
    }
    lines.push('');

    // Relationships
    if (model.relationships.length > 0) {
      lines.push('### Relationships');
      lines.push('');
      for (const rel of model.relationships) {
        let line = `- **${rel.target}** (${rel.type})`;
        if (rel.cascadeDelete || rel.cascadeUpdate) {
          const parts: string[] = [];
          if (rel.cascadeDelete) parts.push(`onDelete: ${rel.cascadeDelete}`);
          if (rel.cascadeUpdate) parts.push(`onUpdate: ${rel.cascadeUpdate}`);
          line += ` [${parts.join(', ')}]`;
        }
        lines.push(line);
      }
      lines.push('');
    }

    // Indexes
    if (model.indexes && model.indexes.length > 0) {
      lines.push('### Indexes');
      lines.push('');
      for (const idx of model.indexes) {
        const uniqueTag = idx.unique ? ' (unique)' : '';
        const nameTag = idx.name ? ` "${idx.name}"` : '';
        lines.push(`- [${idx.columns.join(', ')}]${uniqueTag}${nameTag}`);
      }
      lines.push('');
    }

    // Constraints
    if (model.constraints && model.constraints.length > 0) {
      lines.push('### Constraints');
      lines.push('');
      for (const con of model.constraints) {
        let line = `- **${con.type}** on [${con.columns.join(', ')}]`;
        if (con.expression) {
          line += ` (${con.expression})`;
        }
        lines.push(line);
      }
      lines.push('');
    }
  }

  // Drift section (conditional)
  const drift = detectSchemaDrift(result, adoptedPatterns);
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
