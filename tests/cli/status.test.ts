import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../helpers/fixtures.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Mock picocolors to return plain strings
vi.mock('picocolors', () => ({
  default: {
    cyan: (s: string) => s,
    bold: (s: string) => s,
  },
}));

import { statusCommand } from '../../src/cli/status.js';

describe('statusCommand', () => {
  let tempDir: string;
  let consoleSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tempDir = createTempRepo({});
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanupTempRepo(tempDir);
    consoleSpy.mockRestore();
  });

  it('prints no-state message when state file is absent', async () => {
    await statusCommand(tempDir);

    expect(consoleSpy).toHaveBeenCalledWith(
      'No SkillTrees state found. Run `skilltrees scan` first.',
    );
  });

  it('displays state summary when state file exists', async () => {
    const stateDir = join(tempDir, '.claude');
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(
      join(stateDir, 'skilltrees-state.json'),
      JSON.stringify({
        version: '1.0.0',
        timestamp: '2026-01-01T00:00:00Z',
        scanResults: {},
        userOverrides: {},
        adoptedPatterns: ['named-exports', 'barrel-files'],
        generatedFiles: ['CLAUDE.md', '.claude/settings.json'],
        generatedAgents: ['.claude/agents/engineer.md'],
        lastMapRefresh: '2026-01-02T00:00:00Z',
        generatedMaps: ['.claude/maps/schema-map.md'],
        selectedSkills: ['create-pr', 'review-pr'],
      }),
    );

    await statusCommand(tempDir);

    const output = consoleSpy.mock.calls.map((c) => c[0]).join('\n');
    expect(output).toContain('2026-01-01T00:00:00Z');
    expect(output).toContain('Generated files:');
    expect(output).toContain('2');
    expect(output).toContain('Generated agents:');
    expect(output).toContain('1');
    expect(output).toContain('2026-01-02T00:00:00Z');
    expect(output).toContain('named-exports');
    expect(output).toContain('barrel-files');
    expect(output).toContain('create-pr');
    expect(output).toContain('review-pr');
  });

  it('shows "Never" for map freshness when not refreshed', async () => {
    const stateDir = join(tempDir, '.claude');
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(
      join(stateDir, 'skilltrees-state.json'),
      JSON.stringify({
        version: '1.0.0',
        timestamp: '2026-01-01T00:00:00Z',
        scanResults: {},
        userOverrides: {},
        adoptedPatterns: [],
      }),
    );

    await statusCommand(tempDir);

    const output = consoleSpy.mock.calls.map((c) => c[0]).join('\n');
    expect(output).toContain('Never');
    expect(output).toContain('Adopted patterns:');
    expect(output).toContain('None');
  });
});
