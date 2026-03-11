import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  log: {
    step: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    message: vi.fn(),
  },
  text: vi.fn(),
  select: vi.fn(),
  multiselect: vi.fn(),
  confirm: vi.fn(),
  isCancel: vi.fn().mockReturnValue(false),
  cancel: vi.fn(),
}));

import * as p from '@clack/prompts';
import { reviewPermissions } from '../../../../src/prompts/discussion/categories/permissions.js';
import type { PermissionConfig } from '../../../../src/shared/permissions.js';

const baseConfig: PermissionConfig = {
  allow: [
    'Bash(npm test)',
    'Bash(npm test *)',
    'Bash(npm run build)',
    'Bash(npm run build *)',
  ],
  deny: [
    'Bash(rm -rf *)',
    'Bash(git push --force *)',
    'Read(.env*)',
    'Edit(.env*)',
  ],
};

describe('reviewPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  it('returns empty overrides when user makes no changes', async () => {
    // User says no to modifying allow list, no to modifying deny list
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false)  // Don't modify allows
      .mockResolvedValueOnce(false); // Don't modify denies

    const result = await reviewPermissions(baseConfig);

    expect(result).toEqual({ allow: [], remove: [] });
  });

  it('returns user-added allow entries', async () => {
    // User wants to add custom allows
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(true)   // Yes, modify allows
      .mockResolvedValueOnce(false); // No, don't modify denies
    vi.mocked(p.text).mockResolvedValueOnce('Bash(npx prisma *), Bash(docker compose *)');
    vi.mocked(p.multiselect).mockResolvedValueOnce([]); // No removals from allow

    const result = await reviewPermissions(baseConfig);

    expect(result.allow).toContain('Bash(npx prisma *)');
    expect(result.allow).toContain('Bash(docker compose *)');
    expect(result.remove).toEqual([]);
  });

  it('returns user-removed deny entries (whitelisting)', async () => {
    // User doesn't modify allows, but whitelists some denies
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false)  // Don't modify allows
      .mockResolvedValueOnce(true);  // Yes, modify denies
    vi.mocked(p.multiselect).mockResolvedValueOnce(['Read(.env*)', 'Edit(.env*)']);

    const result = await reviewPermissions(baseConfig);

    expect(result.allow).toEqual([]);
    expect(result.remove).toContain('Read(.env*)');
    expect(result.remove).toContain('Edit(.env*)');
  });

  it('handles both additions and removals together', async () => {
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(true)   // Modify allows
      .mockResolvedValueOnce(true);  // Modify denies
    vi.mocked(p.text).mockResolvedValueOnce('Bash(yarn deploy)');
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce([])                        // No removals from allow
      .mockResolvedValueOnce(['Bash(rm -rf *)']);        // Whitelist one deny

    const result = await reviewPermissions(baseConfig);

    expect(result.allow).toContain('Bash(yarn deploy)');
    expect(result.remove).toContain('Bash(rm -rf *)');
  });

  it('displays the allow and deny lists via log', async () => {
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false);

    await reviewPermissions(baseConfig);

    // Should have displayed allow and deny lists
    expect(vi.mocked(p.log.info).mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
