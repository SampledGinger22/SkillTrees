import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { STATE_FILE, type PersistedState } from './types.js';

/**
 * Save state to the state file path relative to repoRoot.
 * Creates .claude/ directory if needed.
 */
export async function saveState(
  repoRoot: string,
  state: PersistedState,
): Promise<void> {
  const filePath = join(repoRoot, STATE_FILE);
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(state, null, 2), 'utf-8');
}

/**
 * Load state from the state file. Returns null if not found.
 */
export async function loadState(
  repoRoot: string,
): Promise<PersistedState | null> {
  const filePath = join(repoRoot, STATE_FILE);
  try {
    const content = await readFile(filePath, 'utf-8');
    return JSON.parse(content) as PersistedState;
  } catch {
    return null;
  }
}
