import { describe, it, expect, afterEach } from 'vitest';
import { rmSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGitClient, isGitRepo, KNOWN_BOTS } from '../../src/shared/git.js';
import { createMockGitRepo } from '../helpers/mock-git.js';

describe('createGitClient', () => {
  it('returns a SimpleGit instance', () => {
    const git = createGitClient('.');
    expect(git).toBeDefined();
    expect(typeof git.log).toBe('function');
  });
});

describe('isGitRepo', () => {
  let tempDir: string;

  afterEach(() => {
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  });

  it('returns true for a git repository', async () => {
    tempDir = await createMockGitRepo({ commits: [{ message: 'init' }] });
    expect(await isGitRepo(tempDir)).toBe(true);
  });

  it('returns false for a non-repo directory', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'not-a-repo-'));
    expect(await isGitRepo(tempDir)).toBe(false);
  });
});

describe('KNOWN_BOTS', () => {
  it('is a non-empty array of strings', () => {
    expect(Array.isArray(KNOWN_BOTS)).toBe(true);
    expect(KNOWN_BOTS.length).toBeGreaterThan(0);
    for (const bot of KNOWN_BOTS) {
      expect(typeof bot).toBe('string');
    }
  });
});
