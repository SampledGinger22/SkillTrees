/**
 * /create-pr skill generator.
 *
 * Generates SKILL.md + RUNBOOK.md for creating well-structured pull requests.
 * Injects branch naming and commit format from walkthrough git conventions.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  buildSkillFile,
  buildRunbook,
  buildStackArray,
  inferProjectType,
  projectReferences,
  type GeneratedFile,
  type SkillDefinition,
} from './shared.js';

export function generateCreatePrSkill(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const branchPattern = refs.branchNaming || 'feature/description';
  const commitFormat = refs.commitFormat || 'conventional-commits';
  const integrations = discussion.integrations;

  const def: SkillDefinition = {
    name: 'create-pr',
    description: 'Create a well-structured pull request',
    phases: [
      {
        name: 'Prepare',
        goal: 'Create branch and ensure clean working tree',
        instructions: [
          `Create a branch following the project naming convention: \`${branchPattern}\``,
          'Ensure working tree is clean before starting (stash or commit WIP)',
          'Pull latest changes from the base branch to avoid merge conflicts',
        ],
        successCriteria: [
          'Branch created with correct naming pattern',
          'Working tree is clean',
          'Branch is up to date with base',
        ],
      },
      {
        name: 'Structure',
        goal: 'Organize commits into atomic, meaningful units',
        instructions: [
          `Follow the project commit format: \`${commitFormat}\``,
          'Ensure each commit is atomic -- one logical change per commit',
          'Write descriptive commit messages that explain the "why" not just the "what"',
          'Squash fixup commits before submitting',
        ],
        successCriteria: [
          'All commits follow project commit format',
          'Each commit represents one logical change',
          'No fixup or WIP commits remain',
        ],
      },
      {
        name: 'Describe',
        goal: 'Write PR description with full context',
        instructions: [
          'Write a clear title summarizing the change',
          'Include a Context section explaining why this change is needed',
          'Include a Changes section listing what was modified',
          'Include a Testing section describing how to verify',
          'Link to Jira ticket if referenced in branch name or commits',
        ],
        successCriteria: [
          'PR title is concise and descriptive',
          'Description includes context, changes, and testing sections',
          'Jira ticket linked if applicable',
        ],
        gateAfter: true,
      },
      {
        name: 'Submit',
        goal: 'Push branch and create the pull request',
        instructions: [
          'Run `skilltrees refresh` to update analysis maps with your branch changes before pushing',
          'Push branch to remote',
          'Create PR targeting the correct base branch',
          ...(integrations?.gitPlatform === 'github'
            ? [
                'Use the GitHub MCP server to create the PR. Call `create_pull_request` with title, body, base branch, and head branch.',
              ]
            : []),
          'Assign reviewers if configured in project settings',
          'Add appropriate labels if project uses them',
          ...(integrations?.ticketingSystem === 'jira'
            ? [
                'Use Jira MCP to link the PR to the ticket. Call `update_issue` to transition status and add PR link.',
              ]
            : []),
          ...(integrations?.prFeedbackEnabled
            ? ['PR feedback agent will automatically monitor and address review comments.']
            : []),
        ],
        successCriteria: [
          'PR created and visible on remote',
          'Reviewers assigned if applicable',
          'CI pipeline triggered',
          ...(integrations?.ticketingSystem === 'jira' ? ['Jira ticket linked to PR'] : []),
        ],
      },
    ],
    gateCount: 1,
    projectType: inferProjectType(walkthrough),
    stack: buildStackArray(walkthrough),
    requires: ['git-conventions'],
    knowledgeValidation: [
      '.claude/docs/conventions/',
      '.claude/maps/ — if maps are missing or stale, run `skilltrees refresh` first',
    ],
  };

  return [
    {
      path: 'skills/st-create-pr/SKILL.md',
      content: buildSkillFile(def),
      description: 'Create PR skill definition',
    },
    {
      path: 'skills/st-create-pr/RUNBOOK.md',
      content: buildRunbook(def),
      description: 'Create PR runbook',
    },
  ];
}
