import type { TrustLevel } from '../../shared/permissions.js';

const TRUST_DESCRIPTIONS: Record<TrustLevel, string> = {
  strict: 'Only explicitly allowed operations permitted. Maximum security, minimal autonomy.',
  standard:
    'Common development operations allowed, dangerous operations denied. Balanced security and productivity.',
  permissive:
    'Most operations allowed, only truly destructive operations denied. Maximum autonomy.',
};

/**
 * Generate a post-init onboarding summary in markdown format.
 *
 * Lists all generated files, permission level, compliance status,
 * and actionable next steps.
 */
export function generateOnboardingSummary(
  filesGenerated: Array<{ path: string; description: string }>,
  trustLevel: TrustLevel,
  complianceFrameworks: string[],
): string {
  const lines: string[] = [];
  const date = new Date().toISOString().split('T')[0];

  // Header
  lines.push('# SkillTrees Configuration Summary');
  lines.push('');
  lines.push(`Generated on ${date}`);
  lines.push('');

  // Files Generated
  lines.push('## Files Generated');
  lines.push('');
  lines.push('| File | Description |');
  lines.push('|------|-------------|');
  for (const file of filesGenerated) {
    lines.push(`| \`${file.path}\` | ${file.description} |`);
  }
  lines.push('');

  // Permission Level
  lines.push('## Permission Level');
  lines.push('');
  lines.push(`**${trustLevel}** -- ${TRUST_DESCRIPTIONS[trustLevel]}`);
  lines.push('');

  // Compliance
  lines.push('## Compliance');
  lines.push('');
  if (complianceFrameworks.length === 0) {
    lines.push('None configured.');
  } else {
    for (const framework of complianceFrameworks) {
      lines.push(`- ${framework}`);
    }
  }
  lines.push('');

  // Next Steps
  lines.push('## Next Steps');
  lines.push('');
  lines.push('- Claude Code will now follow conventions in CLAUDE.md');
  lines.push(
    '- Use `/st:fix-bug` and `/st:add-feature` for structured workflows (generated in Phase 3)',
  );
  lines.push('- Review `.claude/docs/` for detailed reference documentation');
  lines.push('- Re-run SkillTrees to update configuration if your project changes');
  lines.push('');

  // Deny rule reliability note
  lines.push(
    '> **Note:** For critical security boundaries, PreToolUse hooks provide more reliable enforcement than deny rules alone.',
  );

  return lines.join('\n');
}
