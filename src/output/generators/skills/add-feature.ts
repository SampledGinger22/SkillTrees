/**
 * /add-feature skill generator.
 *
 * Produces SKILL.md + RUNBOOK.md for the feature implementation workflow:
 * Spec -> Design -> Implement -> Verify -> Deliver
 * with gates after Design and Verify (gateCount=2).
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  type SkillDefinition,
  type GeneratedFile,
  buildSkillFile,
  buildRunbook,
  projectReferences,
  structuralStrategyLines,
  buildStackArray,
  inferProjectType,
} from './shared.js';

/**
 * Return the recommended mutation testing tool name for the given language.
 */
function mutationTestingTool(language: string): string {
  const lang = language.toLowerCase();
  if (/typescript|javascript/.test(lang)) return 'Stryker';
  if (/python/.test(lang)) return 'mutmut';
  if (/java|kotlin/.test(lang)) return 'pitest';
  return 'a mutation testing framework';
}

export function generateAddFeatureSkill(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);
  const strategyLines = structuralStrategyLines(walkthrough, discussion);
  const mutTool = mutationTestingTool(walkthrough.stack.language ?? '');

  const implementInstructions = [
    'Write code following project conventions',
    ...(refs.naming ? [`Follow ${refs.naming} naming conventions`] : []),
    ...(refs.quotes ? [`Use ${refs.quotes} quotes per project style`] : []),
    'Self-check implementation against approved patterns',
    ...strategyLines,
  ];

  const testLine = refs.testCommand
    ? `Run tests with \`${refs.testCommand}\` to verify the feature`
    : 'Run the project test suite to verify the feature';

  const def: SkillDefinition = {
    name: 'add-feature',
    description: 'Implement a new feature from spec to delivery',
    phases: [
      {
        name: 'Spec',
        goal: 'Define the behavioral specification for the feature',
        instructions: [
          'Read the feature request or requirements',
          'Write a behavioral spec covering: inputs with types and validation',
          'Define expected outputs for each input scenario',
          'Identify edge cases and failure modes',
          'Document performance considerations if applicable',
        ],
        successCriteria: [
          'Behavioral spec written with inputs, outputs, edge cases, failure modes',
          'Acceptance criteria clearly defined',
        ],
      },
      {
        name: 'Design',
        goal: 'Plan the architecture and implementation approach',
        instructions: [
          'Identify affected areas of the codebase',
          'Choose the architecture approach for the feature',
          'Consider how the feature fits with existing patterns',
          'Document the implementation plan',
        ],
        successCriteria: [
          'Architecture approach defined',
          'Affected files and modules identified',
          'Implementation plan documented',
        ],
        gateAfter: true,
      },
      {
        name: 'Implement',
        goal: 'Write the feature code following project conventions',
        instructions: implementInstructions,
        successCriteria: [
          'Feature code written and compiles',
          'Code follows project conventions and approved patterns',
        ],
      },
      {
        name: 'Verify',
        goal: 'Test the feature thoroughly',
        instructions: [
          testLine,
          'Add comprehensive tests for the new feature',
          'Test edge cases identified in the Spec phase',
          ...(refs.lintCommand ? [`Run linter with \`${refs.lintCommand}\``] : []),
          `Consider mutation testing with ${mutTool} to verify test quality`,
        ],
        successCriteria: [
          'All existing tests still pass',
          'New feature tests added and passing',
          'Edge cases covered by tests',
          'No linting errors introduced',
        ],
        gateAfter: true,
      },
      {
        name: 'Deliver',
        goal: 'Commit, document, and prepare PR',
        instructions: [
          ...(refs.commitFormat
            ? [`Commit using ${refs.commitFormat} format`]
            : ['Commit with a clear feature description']),
          'Update relevant documentation',
          'Prepare pull request with description of changes',
        ],
        successCriteria: [
          'Feature committed with descriptive message',
          'Documentation updated',
          'PR ready for review',
        ],
      },
    ],
    gateCount: 2,
    projectType,
    stack,
    requires: ['stack', 'git-conventions', 'discussion.workflow', 'discussion.conventions'],
    knowledgeValidation: [
      '.claude/docs/architecture/',
      '.claude/docs/best-practices/',
      '.claude/maps/ — if maps are missing or stale, run `skilltrees refresh` first',
    ],
  };

  return [
    {
      path: 'skills/st-add-feature/SKILL.md',
      content: buildSkillFile(def),
      description: 'Feature implementation skill workflow definition',
    },
    {
      path: 'skills/st-add-feature/RUNBOOK.md',
      content: buildRunbook(def),
      description: 'Feature implementation skill runbook with detailed process',
    },
  ];
}
