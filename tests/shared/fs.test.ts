import { describe, it, expect, afterEach } from 'vitest';
import { join } from 'node:path';
import { createTempRepo, cleanupTempRepo } from '../helpers/fixtures.js';
import { discoverFiles, readFileContent, fileExists } from '../../src/shared/fs.js';

describe('discoverFiles', () => {
  let tempDir: string;

  afterEach(() => {
    if (tempDir) cleanupTempRepo(tempDir);
  });

  it('finds files matching glob patterns', async () => {
    tempDir = createTempRepo({
      'src/index.ts': 'export {}',
      'src/utils.ts': 'export {}',
      'README.md': '# hi',
    });
    const files = await discoverFiles(tempDir, ['**/*.ts']);
    expect(files).toHaveLength(2);
    expect(files.sort()).toEqual(['src/index.ts', 'src/utils.ts']);
  });

  it('ignores default directories like node_modules', async () => {
    tempDir = createTempRepo({
      'src/app.ts': 'export {}',
      'node_modules/pkg/index.ts': 'module.exports = {}',
    });
    const files = await discoverFiles(tempDir, ['**/*.ts']);
    expect(files).toEqual(['src/app.ts']);
  });

  it('returns empty array when no matches', async () => {
    tempDir = createTempRepo({ 'file.txt': 'hello' });
    const files = await discoverFiles(tempDir, ['**/*.rs']);
    expect(files).toEqual([]);
  });
});

describe('readFileContent', () => {
  let tempDir: string;

  afterEach(() => {
    if (tempDir) cleanupTempRepo(tempDir);
  });

  it('reads file content as string', async () => {
    tempDir = createTempRepo({ 'test.txt': 'hello world' });
    const content = await readFileContent(join(tempDir, 'test.txt'));
    expect(content).toBe('hello world');
  });

  it('returns null for missing file', async () => {
    const content = await readFileContent('/nonexistent/path/file.txt');
    expect(content).toBeNull();
  });
});

describe('fileExists', () => {
  let tempDir: string;

  afterEach(() => {
    if (tempDir) cleanupTempRepo(tempDir);
  });

  it('returns true for existing file', async () => {
    tempDir = createTempRepo({ 'exists.txt': 'yes' });
    expect(await fileExists(join(tempDir, 'exists.txt'))).toBe(true);
  });

  it('returns false for missing file', async () => {
    expect(await fileExists('/nonexistent/file.txt')).toBe(false);
  });
});
