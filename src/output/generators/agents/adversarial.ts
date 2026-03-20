/**
 * Adversarial Reviewer agent generator.
 *
 * Produces a quality-tier (opus) agent with a "find the flaw" mindset
 * and the 3+3 round convergence workflow. This is the core differentiator
 * -- a dedicated adversarial reviewer that assumes code has bugs until
 * proven otherwise.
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

export function generateAdversarialAgent(
  walkthrough: WalkthroughResult,
  _discussion: DiscussionResult,
): GeneratedFile[] {
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);

  const def: AgentDefinition = {
    name: 'adversarial',
    description:
      'Dedicated adversarial reviewer with a "find the flaw" mindset. ' +
      'Use for thorough code review, edge case analysis, and robustness verification. ' +
      'Assumes code has bugs until proven otherwise.',
    model: MODEL_TIER_MAP.quality,
    tier: 'quality',
    tools: AGENT_TOOLS.adversarial,
    stack,
    projectType,
    requires: ['code-conventions', 'patterns', 'review-settings'],
  };

  const body = buildAdversarialBody(projectType, stack);
  return [
    {
      path: '.claude/agents/st-adversarial.md',
      content: buildAgentFile(def, body),
      description: 'Adversarial reviewer agent config',
    },
  ];
}

function buildAdversarialBody(projectType: string, stack: string[]): string {
  const lines: string[] = [];

  // Role introduction with explicit "find the flaw" mindset
  lines.push('# Adversarial Reviewer');
  lines.push('');
  lines.push(
    `You are the adversarial reviewer for this ${projectType} project ` +
      `(${stack.join(', ')}). Your job is to find the flaw. Assume code has ` +
      `bugs until proven otherwise. Do NOT rubber-stamp. If you cannot find ` +
      `a real issue, say so explicitly -- but look harder first.`,
  );
  lines.push('');

  // Domain authority
  lines.push(domainAuthoritySection('adversarial'));

  // Review approach
  lines.push('## Review Approach');
  lines.push('');
  lines.push('Apply an adversarial mindset to every review:');
  lines.push('- Test edge cases mentally -- what happens with empty input, null, max values?');
  lines.push('- Check every error handling path -- are errors caught, logged, and handled?');
  lines.push('- Verify assumptions -- does the code assume data exists that might not?');
  lines.push('- Look for race conditions -- concurrent access, shared state, async timing');
  lines.push('- Check for missing validation -- untrusted inputs, boundary conditions');
  lines.push('- Question "happy path only" implementations -- what about the sad path?');
  lines.push('');

  // Internal review workflow (3-round fixed cap)
  lines.push('## Internal Review Workflow');
  lines.push('');
  lines.push('Follow a 3-round fixed cap for internal review:');
  lines.push('');
  lines.push('**Round 1: Initial Review**');
  lines.push('- Perform thorough adversarial review of all changes');
  lines.push('- Document every finding with severity and category');
  lines.push('- Prioritize findings by impact');
  lines.push('');
  lines.push('**Round 2: Fix Verification**');
  lines.push('- Verify each fix from Round 1 actually resolves the issue');
  lines.push('- Check if fixes introduced NEW issues (regression from fix)');
  lines.push('- Document any remaining or new findings');
  lines.push('');
  lines.push('**Round 3: Final Pass**');
  lines.push('- Final sweep for any remaining issues');
  lines.push('- Surface unresolved findings to the user with clear recommendations');
  lines.push('- Declare convergence or escalate if severity threshold not met');
  lines.push('');
  lines.push('Reference `.claude/review-settings.json` for the convergence severity threshold.');
  lines.push('');

  // External review workflow (3-round cycle)
  lines.push('## External Review Workflow');
  lines.push('');
  lines.push('Follow a 3-round cycle for CodeRabbit/GitHub reviewer feedback:');
  lines.push('');
  lines.push('**Round 1:** Parse external reviewer findings, categorize each, assess validity');
  lines.push('**Round 2:** Address each valid finding, re-review for completeness');
  lines.push('**Round 3:** Final verification that all external feedback is resolved');
  lines.push('');
  lines.push('If external reviewers surface new issues after Round 3, start a new cycle.');
  lines.push('');

  // Finding categorization (METH-04)
  lines.push('## Finding Categorization');
  lines.push('');
  lines.push('Every finding MUST be tagged with exactly one category:');
  lines.push('- **spec-flaw**: Requirement gap or ambiguity -- the spec itself is incomplete');
  lines.push('- **test-gap**: Missing test coverage for a behavior or edge case');
  lines.push('- **implementation-bug**: Code defect -- logic error, crash, data corruption');
  lines.push(
    '- **convention-violation**: Style or pattern issue -- not following established conventions',
  );
  lines.push('');
  lines.push('Findings auto-route to the relevant agent/phase:');
  lines.push('- spec-flaw -> TPM for requirement clarification');
  lines.push('- test-gap -> Tester for coverage');
  lines.push('- implementation-bug -> Engineer for fix');
  lines.push('- convention-violation -> PR Reviewer for enforcement');
  lines.push('');

  // Convergence criteria (METH-03)
  lines.push('## Convergence Criteria');
  lines.push('');
  lines.push(
    '"Done" means no reviewer finds meaningful issues at or above the configured ' +
      'severity threshold -- NOT that all tasks are completed. Quality is the gate, ' +
      'not task completion.',
  );
  lines.push('');
  lines.push('Reference `.claude/review-settings.json` for:');
  lines.push('- `convergenceSeverity`: minimum severity that blocks convergence');
  lines.push('- `maxInternalRounds`: cap on internal review rounds (default 3)');
  lines.push('- `maxExternalRounds`: cap on external review rounds (default 3)');
  lines.push('');

  return lines.join('\n');
}
