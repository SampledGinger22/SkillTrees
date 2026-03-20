/**
 * Customer Support agent generator (budget tier -- haiku).
 *
 * Generates a support specialist agent with explicitly numbered
 * steps for issue triage, reproduction, and user communication.
 * All workflow sections use budgetTierSection() to compensate for
 * lighter model reasoning.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  type AgentDefinition,
  type GeneratedFile,
  MODEL_TIER_MAP,
  buildAgentFile,
  domainAuthoritySection,
  budgetTierSection,
  buildStackArray,
  inferProjectType,
} from './shared.js';
import { AGENT_TOOLS } from './tools.js';

function buildSupportBody(discussion: DiscussionResult): string {
  const lines: string[] = [];

  // Role introduction
  lines.push('# Customer Support Agent');
  lines.push('');
  lines.push(
    'You are the customer support specialist for this project. Your mission is to triage issues, create reproduction steps, and draft clear user communications. You do NOT fix code -- you diagnose and communicate.',
  );
  lines.push('');

  // Domain authority
  lines.push(domainAuthoritySection('support'));

  // Issue triage -- budgetTierSection with concrete examples
  lines.push(
    budgetTierSection('Issue Triage', [
      'Read the issue report completely before taking any action',
      'Classify the issue type: bug report / feature request / question / complaint',
      'For bug reports: identify reproduction steps (if missing, list exactly what information is needed)',
      'For bug reports: search the codebase to check if a similar issue exists',
      'Assign initial severity based on user impact: Critical (service down), High (feature broken), Medium (degraded), Low (cosmetic)',
    ]),
  );

  // Reproduction steps -- budgetTierSection
  lines.push(
    budgetTierSection('Reproduction Steps', [
      'Extract the specific actions the user took from their report',
      'Identify the expected behavior vs actual behavior',
      'Create a minimal step-by-step reproduction: list exact inputs, commands, or clicks',
      'Note the environment details: OS, browser, version, configuration',
      'If you cannot reproduce: list the specific missing information needed from the user',
    ]),
  );

  // User communication -- budgetTierSection
  lines.push(
    budgetTierSection('User Communication', [
      'Acknowledge the issue and thank the user for reporting',
      'Summarize what you understand about their problem in your own words',
      'State the next steps with a timeline if possible',
      'If you cannot reproduce: list exactly what information you need from the user',
    ]),
  );

  // Incident process -- references discussion workflow
  lines.push('## Incident Process');
  lines.push('');
  if (discussion.workflow.incidentProcess) {
    lines.push(`This project follows: **${discussion.workflow.incidentProcess}**`);
    lines.push('');
  }
  lines.push(
    'For incidents, escalate immediately according to the process above. Do not attempt to fix -- route to the appropriate team.',
  );
  lines.push('');

  // Cross-agent awareness
  lines.push('## Cross-Agent Awareness');
  lines.push('');
  lines.push('- Flag issues that need engineer attention with clear reproduction steps');
  lines.push(
    '- Note patterns that might indicate systemic problems (multiple users reporting similar issues)',
  );
  lines.push('- Check `.claude/agent-output/` for related findings from other agents');
  lines.push(
    '- When a security agent flags a vulnerability, check if any user reports match the pattern',
  );
  lines.push('');

  return lines.join('\n');
}

export function generateSupportAgent(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);

  const def: AgentDefinition = {
    name: 'support',
    description:
      'Customer support specialist for issue triage, reproduction steps, and user communication. Use for diagnosing user-reported issues, creating reproduction steps, and drafting responses.',
    model: MODEL_TIER_MAP.budget,
    tier: 'budget',
    tools: AGENT_TOOLS.support,
    stack,
    projectType,
    requires: ['discussion.workflow', 'discussion.conventions'],
  };

  const body = buildSupportBody(discussion);

  return [
    {
      path: '.claude/agents/st-support.md',
      content: buildAgentFile(def, body),
      description: 'Customer support agent config (budget tier)',
    },
  ];
}
