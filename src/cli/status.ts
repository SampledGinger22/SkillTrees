/**
 * Status command handler.
 *
 * Displays a summary of SkillTrees state: last scan, generated files,
 * agents, map freshness, adopted patterns, and selected skills.
 * Non-interactive -- prints output and returns.
 */

import pc from 'picocolors';
import { loadState } from '../state/store.js';

/**
 * Display SkillTrees project status from persisted state.
 */
export async function statusCommand(repoRoot: string): Promise<void> {
  const state = await loadState(repoRoot);

  if (!state) {
    console.log('No SkillTrees state found. Run `skilltrees scan` first.');
    return;
  }

  console.log(pc.cyan('SkillTrees Status'));
  console.log('');

  // Last scan
  console.log(`${pc.bold('Last scan:')} ${state.timestamp}`);

  // Generated files
  const fileCount = state.generatedFiles?.length ?? 0;
  console.log(`${pc.bold('Generated files:')} ${fileCount}`);
  if (state.generatedFiles && state.generatedFiles.length > 0) {
    for (const f of state.generatedFiles) {
      console.log(`  - ${f}`);
    }
  }

  // Generated agents
  const agentCount = state.generatedAgents?.length ?? 0;
  console.log(`${pc.bold('Generated agents:')} ${agentCount}`);

  // Map freshness
  const mapFreshness = state.lastMapRefresh ?? 'Never';
  console.log(`${pc.bold('Map freshness:')} ${mapFreshness}`);

  // Adopted patterns
  if (state.adoptedPatterns.length > 0) {
    console.log(`${pc.bold('Adopted patterns:')}`);
    for (const p of state.adoptedPatterns) {
      console.log(`  - ${p}`);
    }
  } else {
    console.log(`${pc.bold('Adopted patterns:')} None`);
  }

  // Selected skills
  if (state.selectedSkills && state.selectedSkills.length > 0) {
    console.log(`${pc.bold('Selected skills:')}`);
    for (const s of state.selectedSkills) {
      console.log(`  - ${s}`);
    }
  } else {
    console.log(`${pc.bold('Selected skills:')} None`);
  }
}
