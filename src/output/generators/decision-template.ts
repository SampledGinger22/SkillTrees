/**
 * Decision template generator.
 *
 * Produces an ADR (Architecture Decision Record) template file
 * for the decision journal at .claude/decisions/TEMPLATE.md.
 */

interface GeneratedFile {
  path: string;
  content: string;
  description: string;
}

/**
 * Generate an ADR decision template with YAML frontmatter.
 *
 * The template uses machine-parseable frontmatter format consistent
 * with the project's generated file conventions.
 */
export function generateDecisionTemplate(): GeneratedFile {
  const lines: string[] = [];

  // YAML frontmatter
  lines.push('---');
  lines.push('id: ADR-{NNN}');
  lines.push('title: {Decision title}');
  lines.push('status: proposed');
  lines.push('date: {YYYY-MM-DD}');
  lines.push('decided-by: engineer');
  lines.push('domain: {architecture | data | integration | security | performance | tooling}');
  lines.push('---');
  lines.push('');

  // Body sections
  lines.push('## Context');
  lines.push('');
  lines.push('{Why this decision was needed}');
  lines.push('');
  lines.push('## Decision');
  lines.push('');
  lines.push('{What was decided}');
  lines.push('');
  lines.push('## Alternatives');
  lines.push('');
  lines.push('{What was rejected and why}');
  lines.push('');
  lines.push('## Impact');
  lines.push('');
  lines.push('{What this affects}');

  return {
    path: '.claude/decisions/TEMPLATE.md',
    content: lines.join('\n'),
    description: 'ADR decision template',
  };
}
