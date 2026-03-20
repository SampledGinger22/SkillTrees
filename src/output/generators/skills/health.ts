/**
 * /health skill generator.
 *
 * Generates SKILL.md + RUNBOOK.md for auditing SkillTrees configuration
 * and detecting pattern violations. Full audit tool with 0 gates (read-only).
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

export function generateHealthSkill(
  walkthrough: WalkthroughResult,
  _discussion: DiscussionResult,
): GeneratedFile[] {
  const def: SkillDefinition = {
    name: 'health',
    description: 'Audit SkillTrees configuration and detect pattern violations',
    phases: [
      {
        name: 'Files',
        goal: 'Verify all SkillTrees-generated files exist and are valid',
        instructions: [
          'Check that CLAUDE.md exists and is non-empty',
          'Check that .claude/settings.json exists and is valid JSON',
          'Check that skills/ directory exists and contains skill files',
          'Check that .claude/docs/ directory exists with reference documentation',
          'Check that .claude/rules/ directory exists with rule files',
          'Verify frontmatter validity on all skill files (required fields present)',
          'Check for stale generated-at dates (older than last SkillTrees run)',
        ],
        successCriteria: [
          'All expected files verified',
          'Frontmatter validated on skill files',
          'Stale dates flagged',
        ],
      },
      {
        name: 'Patterns',
        goal: 'Check code against adopted patterns and detect violations',
        instructions: [
          'Read adopted patterns from .claude/skilltrees-state.json',
          'Check code files against adopted convention patterns',
          'Identify files that violate adopted conventions',
          'Flag new files not following established patterns',
          'Report pattern violation details with file paths and line numbers where possible',
        ],
        successCriteria: [
          'All adopted patterns checked',
          'Violations identified with specifics',
          'New files assessed for pattern compliance',
        ],
      },
      {
        name: 'Config',
        goal: 'Validate configuration consistency across generated files',
        instructions: [
          'Verify settings.json permission rules are internally consistent',
          'Check that CLAUDE.md references point to files that actually exist',
          'Validate skill file cross-references (requires, knowledge-validation paths)',
          'Ensure no orphaned or unreferenced generated files',
        ],
        successCriteria: [
          'Permission rules are consistent',
          'All references resolve to existing files',
          'No orphaned files found',
        ],
      },
      {
        name: 'Report',
        goal: 'Output categorized findings as a markdown checklist',
        instructions: [
          'Compile findings into a markdown checklist',
          'Categorize each finding by severity: error, warning, info',
          'Errors: missing required files, invalid config, broken references',
          'Warnings: stale dates, pattern violations, inconsistent permissions',
          'Info: suggestions for improvement, unused patterns',
          'Output the checklist sorted by severity (errors first)',
        ],
        successCriteria: [
          'All findings documented',
          'Findings categorized by severity',
          'Report is readable and actionable',
        ],
      },
    ],
    gateCount: 0,
    projectType: inferProjectType(walkthrough),
    stack: buildStackArray(walkthrough),
    requires: ['stack', 'git-conventions', 'discussion.workflow', 'discussion.conventions'],
    knowledgeValidation: ['.claude/docs/'],
  };

  // Build skill file + append Actions section
  const skillContent =
    buildSkillFile(def) +
    '## Actions\n\n' +
    'Jira ticket creation will be available in Phase 6 -- for now, review findings manually.\n';

  return [
    {
      path: 'skills/st-health/SKILL.md',
      content: skillContent,
      description: 'Health audit skill definition',
    },
    {
      path: 'skills/st-health/RUNBOOK.md',
      content: buildRunbook(def),
      description: 'Health audit runbook',
    },
  ];
}
