/**
 * Skill selection prompt with smart defaults by project type.
 *
 * Presents a @clack/prompts multiselect with all 8 skills,
 * pre-checked based on detected ProjectType.
 */

import * as p from '@clack/prompts';
import type { ProjectType, SkillName } from '../shared/types.js';
import { handleCancel } from './shared.js';

export interface SkillOption {
  value: SkillName;
  label: string;
  hint: string;
}

export const ALL_SKILLS: SkillOption[] = [
  { value: 'fix-bug', label: '/st:fix-bug', hint: 'Diagnose and fix bugs' },
  { value: 'add-feature', label: '/st:add-feature', hint: 'Implement new features' },
  { value: 'add-integration', label: '/st:add-integration', hint: 'Add external integrations' },
  { value: 'create-pr', label: '/st:create-pr', hint: 'Create pull requests' },
  { value: 'review-pr', label: '/st:review-pr', hint: 'Review pull requests' },
  { value: 'document-changes', label: '/st:document-changes', hint: 'Document code changes' },
  { value: 'spec', label: '/st:spec', hint: 'Write behavioral specs' },
  { value: 'health', label: '/st:health', hint: 'Audit SkillTrees configuration' },
];

/**
 * Smart defaults by project type per CONTEXT.md:
 * - api: all 8
 * - ui-app: all except add-integration
 * - cli: all except add-integration, review-pr
 * - library: all except add-integration
 * - data-pipeline: all 8 (similar to api)
 * - monorepo: all 8
 * - unknown: all except add-integration (safe default)
 */
export const SMART_DEFAULTS: Record<ProjectType, SkillName[]> = {
  api: [
    'fix-bug',
    'add-feature',
    'add-integration',
    'create-pr',
    'review-pr',
    'document-changes',
    'spec',
    'health',
  ],
  'ui-app': [
    'fix-bug',
    'add-feature',
    'create-pr',
    'review-pr',
    'document-changes',
    'spec',
    'health',
  ],
  cli: ['fix-bug', 'add-feature', 'create-pr', 'document-changes', 'spec', 'health'],
  library: [
    'fix-bug',
    'add-feature',
    'create-pr',
    'review-pr',
    'document-changes',
    'spec',
    'health',
  ],
  'data-pipeline': [
    'fix-bug',
    'add-feature',
    'add-integration',
    'create-pr',
    'review-pr',
    'document-changes',
    'spec',
    'health',
  ],
  monorepo: [
    'fix-bug',
    'add-feature',
    'add-integration',
    'create-pr',
    'review-pr',
    'document-changes',
    'spec',
    'health',
  ],
  unknown: [
    'fix-bug',
    'add-feature',
    'create-pr',
    'review-pr',
    'document-changes',
    'spec',
    'health',
  ],
};

/**
 * Present skill selection multiselect with smart defaults based on project type.
 * Handles cancellation via handleCancel().
 */
export async function selectSkills(projectType: ProjectType): Promise<SkillName[]> {
  const defaults = SMART_DEFAULTS[projectType] ?? SMART_DEFAULTS['unknown'];

  const selected = await p.multiselect({
    message: 'Which skills should I generate?',
    options: ALL_SKILLS.map((s) => ({
      value: s.value,
      label: s.label,
      hint: s.hint,
    })),
    initialValues: defaults,
  });

  if (p.isCancel(selected)) {
    handleCancel(selected);
  }

  return selected as SkillName[];
}
