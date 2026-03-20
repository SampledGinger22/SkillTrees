/**
 * Session continuity section generator.
 *
 * Produces a markdown section for inclusion in CLAUDE.md that instructs
 * Claude to check project state and analysis maps when starting or
 * resuming work. Uses documentation-based approach rather than custom
 * infrastructure, per user decision.
 */

/**
 * Generate the Session Continuity section for CLAUDE.md.
 *
 * Returns a concise markdown string (under 20 lines) referencing
 * the state file and maps directory.
 */
export function generateSessionContinuitySection(): string {
  const lines: string[] = [];

  lines.push('## Session Continuity');
  lines.push('');
  lines.push('When starting or resuming work, check these files for project context:');
  lines.push('');
  lines.push(
    '- **`.claude/skilltrees-state.json`** -- Project state, scan results, and architectural decisions',
  );
  lines.push('- **`.claude/maps/`** -- Deep analysis maps (schema, workflow, dependency, purity)');
  lines.push('');
  lines.push('Read the state file first to understand project conventions, then consult');
  lines.push('relevant maps for the domain you are working in before making changes.');

  return lines.join('\n');
}
