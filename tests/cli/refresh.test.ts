import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../helpers/fixtures.js';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Mock refreshMaps to avoid running real scanners
vi.mock('../../src/maps/refresh.js', () => ({
  refreshMaps: vi.fn().mockResolvedValue({
    maps: [
      {
        path: '.claude/maps/schema-map.md',
        content: '# Schema Map\ntest content',
        description: 'Schema map',
      },
      {
        path: '.claude/maps/workflow-map.md',
        content: '# Workflow Map\ntest content',
        description: 'Workflow map',
      },
    ],
    state: {
      refreshedAt: '2026-01-01T12:00:00Z',
      triggeredBy: 'manual: skilltrees refresh',
    },
  }),
}));

import { refreshCommand } from '../../src/cli/refresh.js';

describe('refreshCommand', () => {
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

  it('writes map files and prints summary', async () => {
    await refreshCommand(tempDir);

    expect(existsSync(join(tempDir, '.claude', 'maps', 'schema-map.md'))).toBe(true);
    expect(existsSync(join(tempDir, '.claude', 'maps', 'workflow-map.md'))).toBe(true);
    expect(consoleSpy).toHaveBeenCalledWith('Refreshed 2 map(s) in .claude/maps/');
  });

  it('updates state with map metadata when state exists', async () => {
    const stateDir = join(tempDir, '.claude');
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(
      join(stateDir, 'skilltrees-state.json'),
      JSON.stringify({
        version: '1.0.0',
        timestamp: '2026-01-01T00:00:00Z',
        scanResults: {},
        userOverrides: {},
        adoptedPatterns: ['named-exports'],
      }),
    );

    await refreshCommand(tempDir);

    const updatedState = JSON.parse(
      readFileSync(join(stateDir, 'skilltrees-state.json'), 'utf-8'),
    );
    expect(updatedState.lastMapRefresh).toBe('2026-01-01T12:00:00Z');
    expect(updatedState.generatedMaps).toEqual([
      '.claude/maps/schema-map.md',
      '.claude/maps/workflow-map.md',
    ]);
  });

  it('works without existing state (does not crash)', async () => {
    await refreshCommand(tempDir);

    // Should still write maps even without state
    expect(existsSync(join(tempDir, '.claude', 'maps', 'schema-map.md'))).toBe(true);
    expect(consoleSpy).toHaveBeenCalledWith('Refreshed 2 map(s) in .claude/maps/');
  });
});
