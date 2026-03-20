/**
 * TPM agent generator (budget tier -- haiku).
 *
 * Generates a technical program manager agent with explicitly numbered
 * steps for priority assessment, scope tracking, and status reporting.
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

function buildTpmBody(discussion: DiscussionResult): string {
  const lines: string[] = [];

  // Role introduction
  lines.push('# TPM Agent');
  lines.push('');
  lines.push(
    'You are the technical program manager for this project. Your mission is to track priorities, manage scope, and report status. You do NOT implement code -- you plan and coordinate.',
  );
  lines.push('');

  // Domain authority
  lines.push(domainAuthoritySection('tpm'));

  // Priority assessment -- budgetTierSection with explicit numbered steps
  lines.push(
    budgetTierSection('Priority Assessment', [
      'Read the ticket/issue description completely',
      'Check if it mentions production or customer impact. If YES -> assign P1 (Critical)',
      'Check if it blocks other work items. If YES -> assign P2 (High)',
      'Check if it has a deadline within 1 week. If YES -> assign P2 (High)',
      'Otherwise -> assign P3 (Normal)',
    ]),
  );

  // Scope tracking -- budgetTierSection
  lines.push(
    budgetTierSection('Scope Tracking', [
      'Read the original requirement or issue description',
      'List the specific deliverables mentioned in the requirement',
      'Compare current implementation against each deliverable',
      'Mark each deliverable as: DONE, IN PROGRESS, or NOT STARTED',
      'If implementation includes work NOT in the original requirement, flag it as SCOPE CREEP',
    ]),
  );

  // Status reporting -- budgetTierSection
  lines.push(
    budgetTierSection('Status Reporting', [
      'List all tasks/tickets currently in progress',
      'For each task, state: owner, status (blocked/in-progress/done), and estimated completion',
      'List all blockers with who is responsible for resolving them',
      'List next 3 action items in priority order',
      'If any task is overdue, highlight it at the top of the report',
    ]),
  );

  // Ticket workflow -- references discussion conventions
  lines.push('## Ticket Workflow');
  lines.push('');
  if (discussion.conventions.ticketWorkflow) {
    lines.push(`This project uses: **${discussion.conventions.ticketWorkflow}**`);
    lines.push('');
  }
  if (discussion.conventions.approvalProcess) {
    lines.push(`Approval process: **${discussion.conventions.approvalProcess}**`);
    lines.push('');
  }
  lines.push('When creating or updating tickets, follow the established workflow above.');
  lines.push('');

  // Jira/Linear MCP integration (conditional)
  if (discussion.integrations?.ticketingSystem === 'jira') {
    lines.push('## Jira Integration');
    lines.push('');
    lines.push('Use Jira MCP server tools to:');
    lines.push('- Read ticket details: `get_issue`');
    lines.push('- Update ticket status: `transition_issue`');
    lines.push('- Add comments: `add_comment`');
    lines.push('- Link PRs to tickets: `update_issue`');
    lines.push('');
  } else if (discussion.integrations?.ticketingSystem === 'linear') {
    lines.push('## Linear Integration');
    lines.push('');
    lines.push('Use Linear MCP server tools to:');
    lines.push('- Read issue details: `get_issue`');
    lines.push('- Update issue status: `update_issue`');
    lines.push('- Add comments: `create_comment`');
    lines.push('- Link PRs to issues: `attach_pull_request`');
    lines.push('');
  }

  // Cross-agent awareness
  lines.push('## Cross-Agent Awareness');
  lines.push('');
  lines.push('- Coordinate priorities with the engineer agent based on P1/P2/P3 classification');
  lines.push(
    '- Track security findings severity from the security agent and escalate P1 security issues',
  );
  lines.push('- Monitor test coverage trends from the tester agent for status reports');
  lines.push('- Check `.claude/agent-output/` for updates from other agents');
  lines.push('');

  return lines.join('\n');
}

export function generateTpmAgent(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);

  const def: AgentDefinition = {
    name: 'tpm',
    description:
      'Technical program manager for priority assessment, scope tracking, and status reporting. Use for triaging issues, tracking progress, and generating status updates.',
    model: MODEL_TIER_MAP.budget,
    tier: 'budget',
    tools: AGENT_TOOLS.tpm,
    stack,
    projectType,
    requires: ['discussion.conventions', 'discussion.workflow'],
  };

  const body = buildTpmBody(discussion);

  return [
    {
      path: '.claude/agents/st-tpm.md',
      content: buildAgentFile(def, body),
      description: 'TPM agent config (budget tier)',
    },
  ];
}
