import { describe, it, expect } from 'vitest';
import { generateOnboardingSummary } from '../../../src/output/generators/onboarding.js';
import type { TrustLevel } from '../../../src/shared/permissions.js';

const sampleFiles = [
  { path: '.claude/settings.json', description: 'Claude Code permission rules' },
  { path: 'CLAUDE.md', description: 'Project conventions and instructions' },
  { path: '.claude/docs/architecture/services.md', description: 'Service layer reference' },
];

describe('generateOnboardingSummary', () => {
  it('includes header', () => {
    const result = generateOnboardingSummary(sampleFiles, 'standard', []);
    expect(result).toContain('# SkillTrees Configuration Summary');
  });

  it('includes date/timestamp', () => {
    const result = generateOnboardingSummary(sampleFiles, 'standard', []);
    // Should contain a date in YYYY-MM-DD format
    expect(result).toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it('lists all generated files in a table', () => {
    const result = generateOnboardingSummary(sampleFiles, 'standard', []);

    expect(result).toContain('## Files Generated');
    expect(result).toContain('| File | Description |');
    for (const file of sampleFiles) {
      expect(result).toContain(file.path);
      expect(result).toContain(file.description);
    }
  });

  it('describes the trust level', () => {
    const levels: TrustLevel[] = ['strict', 'standard', 'permissive'];

    for (const level of levels) {
      const result = generateOnboardingSummary(sampleFiles, level, []);
      expect(result).toContain('## Permission Level');
      expect(result).toContain(level);
    }
  });

  it('shows compliance frameworks when provided', () => {
    const result = generateOnboardingSummary(sampleFiles, 'standard', ['HIPAA', 'SOC2']);

    expect(result).toContain('## Compliance');
    expect(result).toContain('HIPAA');
    expect(result).toContain('SOC2');
  });

  it('shows "None configured" when no compliance frameworks', () => {
    const result = generateOnboardingSummary(sampleFiles, 'standard', []);

    expect(result).toContain('## Compliance');
    expect(result).toContain('None configured');
  });

  it('handles single compliance framework', () => {
    const result = generateOnboardingSummary(sampleFiles, 'standard', ['GDPR']);

    expect(result).toContain('GDPR');
    expect(result).not.toContain('None configured');
  });

  it('includes next steps with actionable instructions', () => {
    const result = generateOnboardingSummary(sampleFiles, 'standard', []);

    expect(result).toContain('## Next Steps');
    expect(result).toContain('CLAUDE.md');
    expect(result).toContain('/st:fix-bug');
    expect(result).toContain('/st:add-feature');
    expect(result).toContain('.claude/docs/');
    expect(result).toContain('Re-run SkillTrees');
  });

  it('includes deny rule reliability note', () => {
    const result = generateOnboardingSummary(sampleFiles, 'standard', []);

    expect(result).toContain('PreToolUse hooks');
    expect(result).toContain('deny rules');
  });
});
