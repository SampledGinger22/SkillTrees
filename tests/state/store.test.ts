import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createTempRepo, cleanupTempRepo } from '../helpers/fixtures.js';
import { saveState, loadState } from '../../src/state/store.js';
import { STATE_FILE } from '../../src/state/types.js';
import type { PersistedState } from '../../src/state/types.js';

const makeState = (overrides: Partial<PersistedState> = {}): PersistedState => ({
  version: '1.0.0',
  timestamp: '2025-01-01T00:00:00.000Z',
  scanResults: {},
  userOverrides: {},
  adoptedPatterns: [],
  ...overrides,
});

describe('saveState / loadState', () => {
  let tempDir: string;

  afterEach(() => {
    if (tempDir) cleanupTempRepo(tempDir);
  });

  it('round-trips state through save and load', async () => {
    tempDir = createTempRepo({});
    const state = makeState({ adoptedPatterns: ['conventional-commits'] });
    await saveState(tempDir, state);
    const loaded = await loadState(tempDir);
    expect(loaded).toEqual(state);
  });

  it('loadState returns null for missing file', async () => {
    tempDir = createTempRepo({});
    const loaded = await loadState(tempDir);
    expect(loaded).toBeNull();
  });

  it('creates .claude/ directory automatically', async () => {
    tempDir = createTempRepo({});
    await saveState(tempDir, makeState());
    const claudeDir = join(tempDir, '.claude');
    expect(existsSync(claudeDir)).toBe(true);
  });

  it('writes pretty-printed JSON', async () => {
    tempDir = createTempRepo({});
    await saveState(tempDir, makeState());
    const raw = readFileSync(join(tempDir, STATE_FILE), 'utf-8');
    // Pretty-printed JSON has newlines and indentation
    expect(raw).toContain('\n');
    expect(raw).toContain('  ');
    // Should be valid JSON
    expect(() => JSON.parse(raw)).not.toThrow();
  });
});
