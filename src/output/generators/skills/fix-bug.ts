/**
 * /fix-bug skill generator.
 *
 * Produces SKILL.md + RUNBOOK.md for the bug-fix workflow:
 * Understand -> Plan -> Implement -> Verify -> Deliver
 * with gates after Understand and Verify (gateCount=2).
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

export function generateFixBugSkill(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);
  const strategyLines = structuralStrategyLines(walkthrough, discussion);
  const mutTool = mutationTestingTool(walkthrough.stack.language ?? '');

  const implementInstructions = [
    'Apply the minimal fix that addresses the root cause',
    ...(refs.naming ? [`Follow ${refs.naming} naming conventions`] : []),
    ...(refs.quotes ? [`Use ${refs.quotes} quotes per project style`] : []),
    'Avoid changing unrelated code',
    ...strategyLines,
  ];

  const testLine = refs.testCommand
    ? `Run tests with \`${refs.testCommand}\` to verify the fix`
    : 'Run the project test suite to verify the fix';

  const def: SkillDefinition = {
    name: 'fix-bug',
    description: 'Diagnose and fix a bug in the codebase',
    phases: [
      {
        name: 'Understand',
        goal: 'Reproduce the bug and identify its root cause',
        instructions: [
          'Read the bug description and any error messages',
          'Reproduce the bug locally if possible',
          'Identify the root cause by tracing through the code',
          'Document the reproduction steps and expected vs actual behavior',
        ],
        successCriteria: [
          'Root cause identified and documented',
          'Bug can be reproduced or behavior clearly understood',
        ],
        gateAfter: true,
      },
      {
        name: 'Plan',
        goal: 'Determine the fix approach',
        instructions: [
          'Check for similar past fixes in the codebase or git history',
          'Identify all files affected by the bug',
          'Plan the minimal change required to fix the issue',
          'Consider potential side effects of the fix',
        ],
        successCriteria: [
          'Fix approach defined',
          'Affected files identified',
          'Potential side effects considered',
        ],
      },
      {
        name: 'Implement',
        goal: 'Apply the fix following project conventions',
        instructions: implementInstructions,
        successCriteria: [
          'Fix applied with minimal changes',
          'Code follows project conventions',
        ],
      },
      {
        name: 'Verify',
        goal: 'Confirm the fix works and does not break anything',
        instructions: [
          testLine,
          'Add a regression test covering the fixed behavior',
          ...(refs.lintCommand ? [`Run linter with \`${refs.lintCommand}\``] : []),
          `Consider mutation testing with ${mutTool} to verify test quality`,
        ],
        successCriteria: [
          'All existing tests pass',
          'Regression test added and passing',
          'No linting errors introduced',
        ],
        gateAfter: true,
      },
      {
        name: 'Deliver',
        goal: 'Commit and document the fix',
        instructions: [
          ...(refs.commitFormat
            ? [`Commit using ${refs.commitFormat} format`]
            : ['Commit with a clear fix description']),
          'Document what was fixed and why in the commit message',
          'Reference the bug report or issue number if available',
        ],
        successCriteria: [
          'Fix committed with descriptive message',
          'Bug report referenced if applicable',
        ],
      },
    ],
    gateCount: 2,
    projectType,
    stack,
    requires: ['stack', 'git-conventions', 'discussion.workflow'],
    knowledgeValidation: [
      '.claude/docs/architecture/',
      '.claude/docs/conventions/code-style.md',
      '.claude/maps/ — if maps are missing or stale, run `skilltrees refresh` first',
    ],
  };

  return [
    {
      path: 'skills/st-fix-bug/SKILL.md',
      content: buildSkillFile(def),
      description: 'Bug-fix skill workflow definition',
    },
    {
      path: 'skills/st-fix-bug/RUNBOOK.md',
      content: buildRunbook(def),
      description: 'Bug-fix skill runbook with detailed process',
    },
  ];
}
