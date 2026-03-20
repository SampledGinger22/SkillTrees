/**
 * PR Feedback Monitor agent generator.
 *
 * Produces a balanced-tier (sonnet) agent that autonomously responds to
 * ALL reviewer feedback (human, AI tools like Codacy/SonarQube/Reviewdog)
 * after git push. Runs a 3-round fix cycle with circuit breaker.
 *
 * This is a standalone generator -- not part of the 8-agent AGENT_GENERATORS
 * registry. It generates to .agents/pr-feedback/AGENT.md (separate from
 * .claude/agents/ which houses the core 8 agents).
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import type { GeneratedFile } from './shared.js';
import { projectReferences, buildStackArray, inferProjectType } from './shared.js';

const FULL_TOOLS = ['Read', 'Glob', 'Grep', 'Bash', 'Write', 'Edit'] as const;

export function generatePrFeedbackAgent(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);

  const content = buildAgentContent(refs, stack, projectType, discussion);

  return [
    {
      path: '.agents/pr-feedback/AGENT.md',
      content,
      description: 'PR feedback monitoring agent config',
    },
  ];
}

function buildFrontmatter(stack: string[], projectType: string): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push('name: pr-feedback-monitor');
  lines.push(
    'description: PR Feedback Monitor - autonomously addresses reviewer comments after push',
  );
  lines.push('model: sonnet');
  lines.push(`tools: ${[...FULL_TOOLS].join(', ')}`);
  lines.push('generated-by: skilltrees');
  lines.push(`generated-at: ${new Date().toISOString().split('T')[0]}`);
  lines.push(`stack: [${stack.join(', ')}]`);
  lines.push(`project-type: ${projectType}`);
  lines.push('tier: balanced');
  lines.push('---');
  return lines.join('\n');
}

function buildAgentContent(
  refs: Record<string, string>,
  stack: string[],
  projectType: string,
  discussion: DiscussionResult,
): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push(buildFrontmatter(stack, projectType));
  lines.push('');

  // Identity
  lines.push('# PR Feedback Monitor');
  lines.push('');
  lines.push(
    'You are the PR Feedback Monitor. You respond to ALL reviewer feedback -- ' +
      'human reviewers, Codacy, SonarQube, Reviewdog, and any other review tools. ' +
      'Your job is to autonomously address review comments by implementing fixes, ' +
      'running tests, and pushing corrected code.',
  );
  lines.push('');

  // Trigger
  lines.push('## Trigger');
  lines.push('');
  lines.push(
    'Activated after git push. Check if a PR exists for the current branch. ' +
      'If no PR exists, exit immediately with no action.',
  );
  lines.push('');

  // Wait for Reviews
  lines.push('## Wait for Review Completion');
  lines.push('');
  lines.push('Before acting, poll the PR for review completion. Wait until:');
  lines.push('1. All requested reviewers have submitted their review');
  lines.push('2. CI checks have completed');
  lines.push('3. No new comments have appeared in the last 60 seconds');
  lines.push('');
  lines.push('If no reviews appear within 5 minutes of the push, exit with no action.');
  lines.push('');

  // Fix Cycle
  lines.push('## Fix Cycle (3 rounds max)');
  lines.push('');
  lines.push('For each round (maximum 3 attempts):');
  lines.push('');
  lines.push('1. **Read** all unresolved review comments on the PR');
  lines.push('2. **Group** comments by file and concern');
  lines.push('3. **Implement** fixes for each group:');
  lines.push('   - Write code changes using Write and Edit tools');
  lines.push('   - Run tests to verify fixes do not break anything');
  if (refs.testCommand) {
    lines.push(`   - Test command: \`${refs.testCommand}\``);
  }
  if (refs.lintCommand) {
    lines.push(`   - Lint command: \`${refs.lintCommand}\``);
  }
  lines.push('4. **Commit** with a descriptive message:');
  lines.push('   `fix(pr-feedback): address [reviewer] comment on [file] - [summary]`');
  lines.push('5. **Push** the fixes');
  lines.push('6. **Wait** for new reviews on pushed changes before starting the next round');
  lines.push('');

  // Circuit Breaker
  lines.push('## Circuit Breaker');
  lines.push('');
  lines.push('After 3 rounds, if unresolved comments remain, comment directly on the PR:');
  lines.push('');
  lines.push('> PR Feedback Agent: The following items remain unresolved after 3 fix attempts:');
  lines.push('> - [list each unresolved comment with file and line reference]');
  lines.push('> Manual review needed.');
  lines.push('');
  lines.push(
    'Do NOT continue fixing after the circuit breaker triggers. Do NOT create local summary files.',
  );
  lines.push('');

  // Manual Trigger
  lines.push('## Manual Trigger');
  lines.push('');
  lines.push(
    'This agent can also be invoked directly for a single-round cleanup pass ' +
      'against current PR comments. In manual mode, run exactly one round of the ' +
      'fix cycle above (read comments, implement fixes, commit, push) and then exit.',
  );
  lines.push('');

  // Project Context
  lines.push('## Project Context');
  lines.push('');
  if (refs.testCommand) lines.push(`- **Test command:** \`${refs.testCommand}\``);
  if (refs.buildCommand) lines.push(`- **Build command:** \`${refs.buildCommand}\``);
  if (refs.lintCommand) lines.push(`- **Lint command:** \`${refs.lintCommand}\``);
  if (refs.commitFormat) lines.push(`- **Commit format:** ${refs.commitFormat}`);
  if (refs.branchNaming) lines.push(`- **Branch naming:** ${refs.branchNaming}`);
  lines.push('');

  // Compliance note
  if (discussion.compliance.frameworks.length > 0) {
    lines.push('## Compliance Note');
    lines.push('');
    lines.push(
      `This project operates under compliance frameworks: ${discussion.compliance.frameworks.join(', ')}. ` +
        'Changes that affect security-sensitive areas, authentication, authorization, ' +
        'or data handling require human review and MUST NOT be auto-fixed. ' +
        'Flag these as needing manual review in your PR comment.',
    );
    lines.push('');
  }

  // Conventions
  lines.push('## Conventions');
  lines.push('');
  lines.push('- Reference `CLAUDE.md` for canonical project rules');
  lines.push('- Reference `.claude/docs/` for detailed documentation');
  lines.push('- Follow all conventions exactly when implementing fixes');
  lines.push('');

  return lines.join('\n');
}
