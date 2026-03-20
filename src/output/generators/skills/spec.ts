/**
 * /spec skill generator.
 *
 * Produces SKILL.md + RUNBOOK.md for the behavioral specification workflow:
 * Understand -> Define -> Review -> Finalize
 * with a single gate after Review (gateCount=1).
 *
 * This skill directly addresses METH-01: "Spec crystallization: /spec writes
 * behavioral spec before implementation."
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  type SkillDefinition,
  type GeneratedFile,
  buildSkillFile,
  buildRunbook,
  buildStackArray,
  inferProjectType,
} from './shared.js';

export function generateSpecSkill(
  walkthrough: WalkthroughResult,
  _discussion: DiscussionResult,
): GeneratedFile[] {
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);

  const def: SkillDefinition = {
    name: 'spec',
    description: 'Write a behavioral specification before implementation',
    phases: [
      {
        name: 'Understand',
        goal: 'Read and understand the feature request or bug report',
        instructions: [
          'Read the feature request, bug report, or task description',
          'Identify the scope and boundaries of the work',
          'Clarify any ambiguous requirements',
          'Note existing related functionality in the codebase',
        ],
        successCriteria: [
          'Scope clearly understood',
          'Ambiguities identified and clarified',
          'Related code areas noted',
        ],
      },
      {
        name: 'Define',
        goal: 'Write the behavioral spec covering inputs, outputs, edge cases, and failure modes',
        instructions: [
          'Define all inputs with their types and validation rules',
          'Document expected outputs for each input scenario',
          'Identify edge cases and document expected behavior for each',
          'List failure modes and how they should be handled',
          'Document performance considerations if applicable',
          'Write the behavioral spec as a structured document',
        ],
        successCriteria: [
          'All inputs defined with types and validation',
          'Expected outputs documented per scenario',
          'Edge cases identified with expected behavior',
          'Failure modes listed with handling strategy',
          'Behavioral spec is a complete, structured document',
        ],
      },
      {
        name: 'Review',
        goal: 'Present the behavioral spec for confirmation before implementation',
        instructions: [
          'Present the behavioral spec for review',
          'Highlight any assumptions made during specification',
          'Identify areas where the spec may need refinement',
          'Confirm the spec is complete enough to begin implementation',
        ],
        successCriteria: [
          'Spec reviewed and confirmed',
          'Assumptions documented and validated',
          'Spec approved for implementation',
        ],
        gateAfter: true,
      },
      {
        name: 'Finalize',
        goal: 'Save the spec and cross-reference with implementation plan',
        instructions: [
          'Save the behavioral spec to the agreed-upon location',
          'Cross-reference the spec with the implementation plan',
          'Ensure the spec is discoverable by future implementers',
          'Link the spec to relevant architecture documentation',
        ],
        successCriteria: [
          'Spec saved to agreed location',
          'Cross-referenced with implementation plan',
          'Discoverable by team members',
        ],
      },
    ],
    gateCount: 1,
    projectType,
    stack,
    requires: ['stack', 'discussion.workflow'],
    knowledgeValidation: [
      '.claude/docs/architecture/',
      '.claude/maps/ — if maps are missing or stale, run `skilltrees refresh` first',
    ],
  };

  return [
    {
      path: 'skills/st-spec/SKILL.md',
      content: buildSkillFile(def),
      description: 'Behavioral specification skill workflow definition',
    },
    {
      path: 'skills/st-spec/RUNBOOK.md',
      content: buildRunbook(def),
      description: 'Behavioral specification skill runbook with detailed process',
    },
  ];
}
