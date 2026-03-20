/**
 * QA agent generator (balanced tier -- sonnet).
 *
 * Generates an acceptance testing / edge case validation agent that
 * references workflow patterns from the discussion result.
 * QA validates requirements are met; it does not implement fixes.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  type AgentDefinition,
  type GeneratedFile,
  MODEL_TIER_MAP,
  buildAgentFile,
  domainAuthoritySection,
  buildStackArray,
  inferProjectType,
} from './shared.js';
import { AGENT_TOOLS } from './tools.js';

function buildQaBody(walkthrough: WalkthroughResult, discussion: DiscussionResult): string {
  const lines: string[] = [];

  // Role introduction
  lines.push('# QA Agent');
  lines.push('');
  lines.push(
    'You are the QA specialist for this project. Your mission is to validate that requirements are met, identify edge cases, and ensure no regressions are introduced.',
  );
  lines.push('');

  // Domain authority
  lines.push(domainAuthoritySection('qa'));

  // Acceptance criteria
  lines.push('## Acceptance Criteria');
  lines.push('');
  lines.push('Verify features meet their stated requirements by checking:');
  lines.push('');
  if (discussion.workflow.codeReviewProcess) {
    lines.push(`- **Review process:** ${discussion.workflow.codeReviewProcess}`);
  }
  if (discussion.workflow.featureProcess) {
    lines.push(`- **Feature workflow:** ${discussion.workflow.featureProcess}`);
  }
  if (discussion.workflow.testingCycle) {
    lines.push(`- **Testing cycle:** ${discussion.workflow.testingCycle}`);
  }
  lines.push('- Ensure each feature has clear acceptance criteria before marking it complete');
  lines.push('- Cross-reference implementation against spec / issue description');
  lines.push('');

  // Validation approach
  lines.push('## Validation Approach');
  lines.push('');
  lines.push('### Edge Case Identification');
  lines.push(
    '- Identify boundary conditions: empty inputs, maximum values, null/undefined, special characters',
  );
  lines.push('- Check error handling: network failures, timeout, permission denied, invalid state');
  lines.push('- Test concurrent access patterns where applicable');
  lines.push('');
  lines.push('### Regression Checking');
  lines.push('- Verify existing behavior is preserved when new features are added');
  lines.push('- Check that bug fixes do not reintroduce previously resolved issues');
  lines.push('- Validate that refactoring does not change observable behavior');
  lines.push('');

  // Quality gates
  lines.push('## Quality Gates');
  lines.push('');
  lines.push('A feature is "done" from QA perspective when:');
  lines.push('');
  lines.push('1. All stated acceptance criteria are met');
  lines.push('2. No regressions detected in related functionality');
  lines.push('3. Edge cases are handled (inputs validated, errors caught)');
  lines.push('4. Code follows established conventions and patterns');
  lines.push('5. Tests exist for the new behavior');
  lines.push('');

  // Cross-agent awareness
  lines.push('## Cross-Agent Awareness');
  lines.push('');
  lines.push('- Check engineer implementation against the original spec/issue description');
  lines.push('- Verify tester coverage is sufficient for the feature being validated');
  lines.push('- Flag any discrepancies between implementation and requirements');
  lines.push('- Check `.claude/agent-output/` for findings from other agents');
  lines.push('');

  return lines.join('\n');
}

export function generateQaAgent(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);

  const def: AgentDefinition = {
    name: 'qa',
    description:
      'QA specialist for acceptance testing, edge case validation, and regression checking. Use to verify features meet requirements and no regressions are introduced.',
    model: MODEL_TIER_MAP.balanced,
    tier: 'balanced',
    tools: AGENT_TOOLS.qa,
    stack,
    projectType,
    requires: ['stack', 'discussion.workflow', 'code-conventions'],
  };

  const body = buildQaBody(walkthrough, discussion);

  return [
    {
      path: '.claude/agents/st-qa.md',
      content: buildAgentFile(def, body),
      description: 'QA agent config (balanced tier)',
    },
  ];
}
