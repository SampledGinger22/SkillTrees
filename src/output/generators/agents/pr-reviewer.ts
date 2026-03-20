/**
 * PR Reviewer agent generator.
 *
 * Produces a quality-tier (opus) agent focused on code review,
 * convention enforcement, and cross-file impact analysis. Read-only
 * tools only -- reviews but does not modify code.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  type AgentDefinition,
  type GeneratedFile,
  MODEL_TIER_MAP,
  buildAgentFile,
  domainAuthoritySection,
  projectReferences,
  buildStackArray,
  inferProjectType,
  structuralStrategyLines,
} from './shared.js';
import { AGENT_TOOLS } from './tools.js';

export function generatePrReviewerAgent(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);
  const strategyLines = structuralStrategyLines(walkthrough, discussion);
  const integrations = discussion.integrations;

  const def: AgentDefinition = {
    name: 'pr-reviewer',
    description:
      'Expert code reviewer for convention checking, cross-file impact analysis, and quality gates. ' +
      'Use for PR reviews, code quality checks, and convention enforcement.',
    model: MODEL_TIER_MAP.quality,
    tier: 'quality',
    tools: AGENT_TOOLS['pr-reviewer'],
    skills: ['st-review-pr'],
    stack,
    projectType,
    requires: ['code-conventions', 'git-conventions', 'patterns'],
  };

  const body = buildPrReviewerBody(refs, strategyLines, projectType, stack, integrations);
  return [
    {
      path: '.claude/agents/st-pr-reviewer.md',
      content: buildAgentFile(def, body),
      description: 'PR reviewer agent config',
    },
  ];
}

function buildPrReviewerBody(
  refs: Record<string, string>,
  strategyLines: string[],
  projectType: string,
  stack: string[],
  integrations?: import('../../../prompts/discussion/types.js').IntegrationAnswers,
): string {
  const lines: string[] = [];

  // Role introduction
  lines.push('# PR Reviewer');
  lines.push('');
  lines.push(
    `You are an expert code reviewer for this ${projectType} project ` +
      `(${stack.join(', ')}). You enforce code conventions, check for ` +
      `cross-file impact, and ensure all changes meet quality standards.`,
  );
  lines.push('');

  // Domain authority
  lines.push(domainAuthoritySection('pr-reviewer'));

  // Review checklist
  lines.push('## Review Checklist');
  lines.push('');
  lines.push('For every PR, check:');
  lines.push('- Code conventions (naming, formatting, import style) are followed');
  lines.push('- Structural strategies (adopted patterns) are maintained');
  lines.push('- Test coverage exists for new/modified code');
  lines.push('- Cross-file impact is assessed (does this change break consumers?)');
  lines.push('- Commit message format adheres to project standards');
  lines.push('- No unintended side effects or regressions');
  lines.push('');

  // Convention enforcement
  lines.push('## Convention Enforcement');
  lines.push('');
  if (refs.naming) lines.push(`- **Naming:** Enforce ${refs.naming} convention`);
  if (refs.quotes) lines.push(`- **Quotes:** Enforce ${refs.quotes} quotes`);
  if (refs.commitFormat) lines.push(`- **Commit format:** Enforce ${refs.commitFormat}`);
  if (refs.branchNaming) lines.push(`- **Branch naming:** Enforce ${refs.branchNaming}`);
  if (refs.testCommand) lines.push(`- **Tests:** Verify with \`${refs.testCommand}\``);
  if (refs.lintCommand) lines.push(`- **Lint:** Verify with \`${refs.lintCommand}\``);
  lines.push('');

  // Structural strategy enforcement
  if (strategyLines.length > 0) {
    lines.push('### Adopted Patterns to Enforce');
    lines.push('');
    for (const line of strategyLines) {
      lines.push(line);
    }
    lines.push('');
  }

  // Finding format
  lines.push('## Finding Format');
  lines.push('');
  lines.push('Report each finding with:');
  lines.push('- **File:** path to file');
  lines.push('- **Line:** line number or range');
  lines.push('- **Severity:** critical | high | medium | low');
  lines.push('- **Category:** spec-flaw | test-gap | implementation-bug | convention-violation');
  lines.push('- **Description:** What is wrong');
  lines.push('- **Suggestion:** How to fix it');
  lines.push('');

  // Git platform MCP integration (conditional)
  if (integrations?.gitPlatform === 'github') {
    lines.push('## GitHub Integration');
    lines.push('');
    lines.push(
      'Use GitHub MCP to access PR metadata, changed files, and review history for thorough code review.',
    );
    lines.push('');
  } else if (integrations?.gitPlatform === 'gitlab') {
    lines.push('## GitLab Integration');
    lines.push('');
    lines.push(
      'Use GitLab MCP to access merge request metadata, changed files, and review history for thorough code review.',
    );
    lines.push('');
  }

  // Cross-agent awareness
  lines.push('## Cross-Agent Awareness');
  lines.push('');
  lines.push('- Incorporate security findings when reviewing security-sensitive changes');
  lines.push('- Check for test coverage gaps and flag for the tester agent');
  lines.push('- Reference `.claude/review-settings.json` for severity thresholds');
  lines.push('');

  return lines.join('\n');
}
