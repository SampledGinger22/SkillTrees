import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateSettingsJson } from '../../../src/output/generators/settings-json.js';
import type { WalkthroughResult } from '../../../src/prompts/walkthrough.js';
import type { TrustLevel } from '../../../src/shared/permissions.js';

// Mock the dependencies
vi.mock('../../../src/shared/permissions.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/shared/permissions.js')>();
  return {
    ...actual,
    buildPermissions: vi.fn().mockReturnValue({
      allow: ['Bash(npm test)', 'Bash(npm test *)'],
      deny: ['Bash(rm -rf *)', 'Read(.env*)'],
    }),
  };
});

vi.mock('../../../src/output/merge.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/output/merge.js')>();
  return {
    ...actual,
    mergeSettingsJson: vi
      .fn()
      .mockImplementation((_existing: string, generated: Record<string, unknown>) => {
        // Simulate real merge behavior: preserve existing + add generated
        return JSON.stringify({ mcpServers: {}, ...generated }, null, 2);
      }),
  };
});

import { buildPermissions } from '../../../src/shared/permissions.js';
import { mergeSettingsJson } from '../../../src/output/merge.js';

const mockWalkthrough = {
  stack: {
    runtime: 'node',
    language: 'typescript',
    frameworks: ['express'],
    testCommand: 'npm test',
    buildCommand: 'npm run build',
    lintCommand: 'npm run lint',
    packageManager: 'npm',
    confidence: 'HIGH' as const,
  },
  gitConventions: {} as WalkthroughResult['gitConventions'],
  codeConventions: {} as WalkthroughResult['codeConventions'],
  structure: {} as WalkthroughResult['structure'],
  patterns: {} as WalkthroughResult['patterns'],
  customSkills: [],
  proceed: true,
} as WalkthroughResult;

describe('generateSettingsJson', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('produces valid JSON with permissions.allow and permissions.deny', () => {
    const result = generateSettingsJson(
      mockWalkthrough,
      'standard',
      { allow: [], remove: [] },
      null,
    );

    const parsed = JSON.parse(result);
    expect(parsed).toHaveProperty('permissions');
    expect(parsed.permissions).toHaveProperty('allow');
    expect(parsed.permissions).toHaveProperty('deny');
    expect(Array.isArray(parsed.permissions.allow)).toBe(true);
    expect(Array.isArray(parsed.permissions.deny)).toBe(true);
  });

  it('calls buildPermissions with correct arguments', () => {
    const overrides = { allow: ['Bash(custom)'], remove: ['Bash(rm -rf *)'] };

    generateSettingsJson(mockWalkthrough, 'strict', overrides, null);

    expect(buildPermissions).toHaveBeenCalledWith(mockWalkthrough, 'strict', overrides);
  });

  it('uses mergeSettingsJson when existingSettingsJson is provided', () => {
    const existing = JSON.stringify({ mcpServers: { test: {} } }, null, 2);

    generateSettingsJson(mockWalkthrough, 'standard', { allow: [], remove: [] }, existing);

    expect(mergeSettingsJson).toHaveBeenCalledWith(
      existing,
      expect.objectContaining({
        permissions: expect.objectContaining({
          allow: expect.any(Array),
          deny: expect.any(Array),
        }),
      }),
    );
  });

  it('does not call mergeSettingsJson when existingSettingsJson is null', () => {
    generateSettingsJson(mockWalkthrough, 'standard', { allow: [], remove: [] }, null);

    expect(mergeSettingsJson).not.toHaveBeenCalled();
  });

  it('returns formatted JSON with 2-space indent', () => {
    const result = generateSettingsJson(
      mockWalkthrough,
      'standard',
      { allow: [], remove: [] },
      null,
    );

    // Should be pretty-printed
    expect(result).toContain('\n');
    expect(result).toContain('  ');
    // Verify it re-parses
    expect(() => JSON.parse(result)).not.toThrow();
  });

  it('works for all three trust levels', () => {
    const levels: TrustLevel[] = ['strict', 'standard', 'permissive'];

    for (const level of levels) {
      const result = generateSettingsJson(mockWalkthrough, level, { allow: [], remove: [] }, null);

      const parsed = JSON.parse(result);
      expect(parsed.permissions).toBeDefined();
      expect(buildPermissions).toHaveBeenCalledWith(mockWalkthrough, level, {
        allow: [],
        remove: [],
      });
    }
  });
});
