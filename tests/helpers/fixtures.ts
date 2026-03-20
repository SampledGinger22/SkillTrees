import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

/**
 * Create a temporary directory with the specified files.
 * Keys are relative file paths, values are file contents.
 */
export function createTempRepo(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'skilltrees-test-'));

  for (const [relativePath, content] of Object.entries(files)) {
    const fullPath = join(dir, relativePath);
    const parentDir = join(fullPath, '..');
    mkdirSync(parentDir, { recursive: true });
    writeFileSync(fullPath, content, 'utf-8');
  }

  return dir;
}

/**
 * Remove a temporary test repo directory.
 */
export function cleanupTempRepo(path: string): void {
  rmSync(path, { recursive: true, force: true, maxRetries: 3 });
}
