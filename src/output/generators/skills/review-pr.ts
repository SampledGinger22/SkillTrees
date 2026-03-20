/**
 * /review-pr skill generator.
 *
 * Generates SKILL.md + RUNBOOK.md for reviewing pull requests.
 * Includes structural strategy checks, security analysis, and
 * compliance framework verification when applicable.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  buildSkillFile,
  buildRunbook,
  buildStackArray,
  inferProjectType,
  structuralStrategyLines,
  type GeneratedFile,
  type SkillDefinition,
} from './shared.js';

export function generateReviewPrSkill(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const strategyLines = structuralStrategyLines(walkthrough, discussion);
  const complianceFrameworks = discussion.compliance.frameworks ?? [];
  const integrations = discussion.integrations;

  // Build Analyze phase instructions
  const analyzeInstructions: string[] = [
    'Check code quality: naming conventions, structure, error handling, readability',
    'Check security: OWASP common issues, hardcoded secrets, SQL injection, XSS, CSRF',
    'Check convention adherence against adopted project patterns',
  ];

  // Add structural strategy checks if patterns are adopted
  for (const line of strategyLines) {
    analyzeInstructions.push(`Verify: ${line.replace(/^- /, '')}`);
  }

  // Add compliance-specific checks if frameworks are defined
  if (complianceFrameworks.length > 0) {
    analyzeInstructions.push(
      `Verify compliance with: ${complianceFrameworks.join(', ')} -- check for violations specific to these frameworks`,
    );
  }

  const def: SkillDefinition = {
    name: 'review-pr',
    description: 'Review a pull request for quality, security, and convention adherence',
    phases: [
      {
        name: 'Understand',
        goal: 'Understand the intent and scope of the PR',
        instructions: [
          'Read the PR description and linked tickets to understand intent',
          'Identify the scope of changes -- which files and subsystems are affected',
          'Note the expected behavior changes',
          ...(integrations?.gitPlatform === 'github'
            ? [
                'Use GitHub MCP to fetch PR details, changed files, and existing review comments via `get_pull_request` and `list_pull_request_files`.',
              ]
            : []),
          ...(integrations?.gitPlatform === 'gitlab'
            ? [
                'Use GitLab MCP to fetch merge request details, changed files, and existing comments via `get_merge_request` and `list_merge_request_changes`.',
              ]
            : []),
        ],
        successCriteria: [
          'PR intent is clearly understood',
          'Scope of changes identified',
          'Expected behavior documented',
        ],
      },
      {
        name: 'Analyze',
        goal: 'Evaluate code quality, security, and convention compliance',
        instructions: analyzeInstructions,
        successCriteria: [
          'Code quality issues identified',
          'Security concerns flagged',
          'Convention violations noted',
          ...(strategyLines.length > 0 ? ['Structural strategy compliance verified'] : []),
          ...(complianceFrameworks.length > 0 ? ['Compliance framework requirements checked'] : []),
        ],
      },
      {
        name: 'Assess',
        goal: 'Evaluate test coverage and regression risk',
        instructions: [
          'Evaluate test coverage for changed code paths',
          'Identify missing edge cases that should be tested',
          'Assess regression risk -- could this break existing functionality?',
          'Check for performance implications of the changes',
        ],
        successCriteria: [
          'Test coverage assessment complete',
          'Missing test cases identified',
          'Regression risk evaluated',
        ],
      },
      {
        name: 'Report',
        goal: 'Compile findings and provide actionable feedback',
        instructions: [
          'Compile findings with severity levels: critical, warning, suggestion',
          'For each issue, suggest a specific improvement with code examples where helpful',
          'Summarize overall assessment: approve, request changes, or comment',
          'Be constructive -- focus on improving the code, not criticizing the author',
        ],
        successCriteria: [
          'All findings documented with severity',
          'Actionable suggestions provided',
          'Overall assessment stated',
        ],
        gateAfter: true,
      },
    ],
    gateCount: 1,
    projectType: inferProjectType(walkthrough),
    stack: buildStackArray(walkthrough),
    requires: ['stack', 'git-conventions', 'discussion.conventions'],
    knowledgeValidation: [
      '.claude/docs/architecture/',
      '.claude/docs/conventions/',
      '.claude/docs/best-practices/',
    ],
  };

  return [
    {
      path: 'skills/st-review-pr/SKILL.md',
      content: buildSkillFile(def),
      description: 'Review PR skill definition',
    },
    {
      path: 'skills/st-review-pr/RUNBOOK.md',
      content: buildRunbook(def),
      description: 'Review PR runbook',
    },
  ];
}
