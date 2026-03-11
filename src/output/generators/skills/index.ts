/**
 * Skill generator registry and dispatch.
 *
 * Maps all 8 skill names to their generator functions.
 * Placeholder generators return empty arrays -- replaced by actual
 * generators in plans 02 and 03.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import type { SkillName } from '../../../shared/types.js';
import type { GeneratedFile } from './shared.js';
import { generateCreatePrSkill } from './create-pr.js';
import { generateReviewPrSkill } from './review-pr.js';
import { generateDocumentChangesSkill } from './document-changes.js';
import { generateHealthSkill } from './health.js';

export type SkillGenerator = (
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
) => GeneratedFile[];

/**
 * Registry mapping all 8 skill names to their generator functions.
 * Placeholder generators return empty arrays until replaced by actual implementations.
 */
export const SKILL_GENERATORS: Record<SkillName, SkillGenerator> = {
  'fix-bug': () => [],
  'add-feature': () => [],
  'add-integration': () => [],
  'create-pr': generateCreatePrSkill,
  'review-pr': generateReviewPrSkill,
  'document-changes': generateDocumentChangesSkill,
  'spec': () => [],
  'health': generateHealthSkill,
};

/**
 * Generate skill files for the selected skills.
 *
 * Iterates selected skill names, looks up the generator in the registry,
 * calls it, and accumulates all generated files. Unknown skill names are
 * silently skipped.
 */
export function generateSelectedSkills(
  selectedSkills: string[],
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  for (const skillName of selectedSkills) {
    const generator = SKILL_GENERATORS[skillName as SkillName];
    if (generator) {
      files.push(...generator(walkthrough, discussion));
    }
  }
  return files;
}
