/**
 * /document-changes skill generator.
 *
 * Generates SKILL.md + RUNBOOK.md for documenting code changes
 * across changelog, ADRs, inline comments, and PR descriptions.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  buildSkillFile,
  buildRunbook,
  buildStackArray,
  inferProjectType,
  type GeneratedFile,
  type SkillDefinition,
} from './shared.js';

export function generateDocumentChangesSkill(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const integrations = discussion.integrations;
  const def: SkillDefinition = {
    name: 'document-changes',
    description: 'Document code changes across all relevant artifacts',
    phases: [
      {
        name: 'Audit',
        goal: 'Identify what changed and what needs documentation',
        instructions: [
          'Identify all files modified, features added or removed, and APIs altered',
          'Determine which documentation artifacts need updating',
          'Check if changes include architectural decisions that warrant an ADR',
        ],
        successCriteria: [
          'Complete list of changes identified',
          'Documentation artifacts to update determined',
          'ADR need assessed',
        ],
      },
      {
        name: 'Draft',
        goal: 'Create all documentation drafts',
        instructions: [
          'Write changelog entry following project format if one exists',
          'Create ADR if an architectural decision was made (use standard ADR template)',
          'Add or update inline comments for complex logic that was added or changed',
          'Draft PR description with context, changes, and testing sections',
        ],
        successCriteria: [
          'Changelog entry drafted',
          'ADR created if applicable',
          'Inline comments added for complex logic',
          'PR description drafted',
        ],
        gateAfter: true,
      },
      {
        name: 'Review',
        goal: 'Verify documentation accuracy and completeness',
        instructions: [
          'Verify documentation accurately reflects the code changes',
          'Check for missing context that would help future readers',
          'Ensure terminology is consistent with project conventions',
          'Confirm all modified APIs have updated documentation',
        ],
        successCriteria: [
          'Documentation accurately describes changes',
          'No missing context identified',
          'Terminology is consistent',
        ],
      },
      {
        name: 'Publish',
        goal: 'Commit documentation and update external trackers',
        instructions: [
          'Commit documentation changes with appropriate commit message',
          'Update Jira ticket if referenced in the changes',
          ...(integrations?.ticketingSystem === 'jira'
            ? [
                'Use Jira MCP to update the ticket with documentation changes. Call `add_comment` with summary of documentation updates.',
              ]
            : []),
          'Verify all documentation files are properly formatted',
        ],
        successCriteria: [
          'Documentation committed',
          'Jira ticket updated if applicable',
          'All files properly formatted',
        ],
        gateAfter: true,
      },
    ],
    gateCount: 2,
    projectType: inferProjectType(walkthrough),
    stack: buildStackArray(walkthrough),
    requires: ['git-conventions', 'discussion.conventions'],
    knowledgeValidation: ['.claude/docs/conventions/'],
  };

  return [
    {
      path: 'skills/st-document-changes/SKILL.md',
      content: buildSkillFile(def),
      description: 'Document changes skill definition',
    },
    {
      path: 'skills/st-document-changes/RUNBOOK.md',
      content: buildRunbook(def),
      description: 'Document changes runbook',
    },
  ];
}
