import fg from 'fast-glob';
import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';

const DEFAULT_IGNORE = [
  'node_modules',
  'vendor',
  'dist',
  'build',
  '.git',
  '__pycache__',
  '.venv',
  'venv',
  '.next',
  'target',
  'coverage',
  '.cache',
];

export async function discoverFiles(
  repoRoot: string,
  patterns: string[],
  extraIgnore: string[] = [],
): Promise<string[]> {
  const ignore = [...DEFAULT_IGNORE, ...extraIgnore].map((d) => `**/${d}/**`);

  return fg(patterns, {
    cwd: repoRoot,
    ignore,
    absolute: false,
    dot: true,
  });
}

export async function readFileContent(
  filePath: string,
): Promise<string | null> {
  try {
    return await readFile(filePath, 'utf-8');
  } catch {
    return null;
  }
}

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}
