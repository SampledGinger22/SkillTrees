/**
 * Refresh command handler.
 *
 * Re-runs map generation from the current working tree without requiring
 * a full scan/discussion. Writes map files to .claude/maps/ and updates
 * persisted state with lastMapRefresh and generatedMaps.
 * Non-interactive -- prints summary and returns.
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { refreshMaps } from '../maps/refresh.js';
import { loadState, saveState } from '../state/store.js';

/**
 * Run map refresh and update state.
 */
export async function refreshCommand(repoRoot: string): Promise<void> {
  const result = await refreshMaps(repoRoot, 'manual: skilltrees refresh');

  // Write each map file
  for (const map of result.maps) {
    const fullPath = join(repoRoot, map.path);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, map.content, 'utf-8');
  }

  // Update state
  const state = await loadState(repoRoot);
  if (state) {
    state.lastMapRefresh = result.state.refreshedAt;
    state.generatedMaps = result.maps.map((m) => m.path);
    await saveState(repoRoot, state);
  }

  console.log(`Refreshed ${result.maps.length} map(s) in .claude/maps/`);
}
