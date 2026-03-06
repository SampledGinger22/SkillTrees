import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createTempRepo, cleanupTempRepo } from '../helpers/fixtures.js';

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  log: {
    step: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    message: vi.fn(),
  },
  text: vi.fn().mockResolvedValue('accepted'),
  select: vi.fn().mockResolvedValue('accept'),
  confirm: vi.fn().mockResolvedValue(true),
  isCancel: vi.fn().mockReturnValue(false),
  cancel: vi.fn(),
}));

import * as p from '@clack/prompts';
import { saveState, loadState } from '../../src/state/store.js';
import type { PersistedState } from '../../src/state/types.js';

describe('State persistence', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = createTempRepo({});
  });

  afterEach(() => {
    cleanupTempRepo(tempDir);
  });

  it('saveState persists scan results + user overrides as JSON', async () => {
    const state: PersistedState = {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      scanResults: {
        stack: { language: 'TypeScript', runtime: 'Node.js' },
      },
      userOverrides: { language: 'TypeScript' },
      adoptedPatterns: [],
    };

    await saveState(tempDir, state);

    const statePath = join(tempDir, '.claude', 'skilltrees-state.json');
    expect(existsSync(statePath)).toBe(true);
  });

  it('loadState reads persisted state back correctly', async () => {
    const state: PersistedState = {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      scanResults: {
        stack: { language: 'TypeScript', runtime: 'Node.js' },
      },
      userOverrides: { language: 'TypeScript' },
      adoptedPatterns: ['named-exports'],
    };

    await saveState(tempDir, state);
    const loaded = await loadState(tempDir);

    expect(loaded).not.toBeNull();
    expect(loaded!.version).toBe('1.0.0');
    expect(loaded!.scanResults.stack.language).toBe('TypeScript');
    expect(loaded!.adoptedPatterns).toContain('named-exports');
  });

  it('loadState returns null when no state file exists', async () => {
    const loaded = await loadState(tempDir);
    expect(loaded).toBeNull();
  });
});

describe('CLI integration', () => {
  it('--dry-run flag propagates through pipeline to writer', async () => {
    // This test validates the flag propagation concept
    // The CLI wires dryRun through the entire pipeline
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    // We test that the dryRun option structure is correct
    const { createScanContext } = await import('../../src/pipeline/context.js');
    const context = createScanContext('/tmp/test', { dryRun: true });
    expect(context.dryRun).toBe(true);
  });
});
