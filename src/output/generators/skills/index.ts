/**
 * Skill generator registry and dispatch.
 *
 * Maps all 8 skill names to their generator functions.
 * All generators are now implemented -- no more placeholders.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import type { SkillName } from '../../../shared/types.js';
import type { GeneratedFile } from './shared.js';
import { generateFixBugSkill } from './fix-bug.js';
import { generateAddFeatureSkill } from './add-feature.js';
import { generateAddIntegrationSkill } from './add-integration.js';
import { generateCreatePrSkill } from './create-pr.js';
import { generateReviewPrSkill } from './review-pr.js';
import { generateDocumentChangesSkill } from './document-changes.js';
import { generateSpecSkill } from './spec.js';
import { generateHealthSkill } from './health.js';

export type SkillGenerator = (
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
) => GeneratedFile[];

/**
 * Registry mapping all 8 skill names to their generator functions.
 */
export const SKILL_GENERATORS: Record<SkillName, SkillGenerator> = {
  'fix-bug': generateFixBugSkill,
  'add-feature': generateAddFeatureSkill,
  'add-integration': generateAddIntegrationSkill,
  'create-pr': generateCreatePrSkill,
  'review-pr': generateReviewPrSkill,
  'document-changes': generateDocumentChangesSkill,
  'spec': generateSpecSkill,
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
