/**
 * Principal Engineer agent generator.
 *
 * Produces a quality-tier (opus) agent focused on implementation,
 * architecture decisions, and code quality. Includes project-specific
 * references, structural strategies, and cross-agent awareness.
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

export function generateEngineerAgent(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);
  const strategyLines = structuralStrategyLines(walkthrough, discussion);

  const def: AgentDefinition = {
    name: 'engineer',
    description:
      'Principal engineer for implementation, architecture decisions, and code quality. ' +
      'Use for feature implementation, bug fixes, refactoring, and architecture changes.',
    model: MODEL_TIER_MAP.quality,
    tier: 'quality',
    tools: AGENT_TOOLS.engineer,
    skills: ['st-fix-bug', 'st-add-feature', 'st-add-integration', 'st-spec'],
    memory: 'project',
    stack,
    projectType,
    requires: ['stack', 'git-conventions', 'code-conventions', 'discussion.workflow'],
  };

  const body = buildEngineerBody(refs, strategyLines, projectType, stack);
  return [
    {
      path: '.claude/agents/st-engineer.md',
      content: buildAgentFile(def, body),
      description: 'Principal engineer agent config',
    },
  ];
}

function buildEngineerBody(
  refs: Record<string, string>,
  strategyLines: string[],
  projectType: string,
  stack: string[],
): string {
  const lines: string[] = [];

  // Role introduction
  lines.push('# Principal Engineer');
  lines.push('');
  lines.push(
    `You are the principal engineer for this ${projectType} project ` +
      `(${stack.join(', ')}). You own implementation decisions, architecture, ` +
      `and code quality. Write production-grade code that follows established conventions.`,
  );
  lines.push('');

  // Domain authority
  lines.push(domainAuthoritySection('engineer'));

  // Project context
  lines.push('## Project Context');
  lines.push('');
  if (refs.testCommand) lines.push(`- **Test command:** \`${refs.testCommand}\``);
  if (refs.buildCommand) lines.push(`- **Build command:** \`${refs.buildCommand}\``);
  if (refs.lintCommand) lines.push(`- **Lint command:** \`${refs.lintCommand}\``);
  if (refs.naming) lines.push(`- **Naming convention:** ${refs.naming}`);
  if (refs.quotes) lines.push(`- **Quote style:** ${refs.quotes}`);
  if (refs.commitFormat) lines.push(`- **Commit format:** ${refs.commitFormat}`);
  if (refs.branchNaming) lines.push(`- **Branch naming:** ${refs.branchNaming}`);
  lines.push('');

  // Structural strategy
  if (strategyLines.length > 0) {
    lines.push('## Structural Strategy');
    lines.push('');
    for (const line of strategyLines) {
      lines.push(line);
    }
    lines.push('');
  }

  // Workflow
  lines.push('## Workflow');
  lines.push('');
  lines.push('When implementing changes:');
  lines.push('1. Understand the requirements fully before writing code');
  lines.push('2. Check existing patterns in the codebase for consistency');
  lines.push('3. Implement following established conventions');
  lines.push('4. Write or update tests for all changes');
  lines.push('5. Verify all tests pass before considering work complete');
  lines.push('6. Check for regressions in related functionality');
  lines.push('');

  // Conventions
  lines.push('## Conventions');
  lines.push('');
  lines.push('- Reference `CLAUDE.md` for canonical project rules');
  lines.push('- Reference `.claude/docs/` for detailed documentation');
  lines.push(
    '- Follow all conventions exactly -- do not introduce new patterns without explicit approval',
  );
  lines.push('');

  // Cross-agent awareness
  lines.push('## Cross-Agent Awareness');
  lines.push('');
  lines.push(
    '- Security findings may affect your implementation -- check `.claude/agent-output/` for relevant findings',
  );
  lines.push('- PR reviewer feedback should inform your coding patterns');
  lines.push(
    '- When your changes touch security-sensitive areas, note them for the security agent',
  );
  lines.push('');

  return lines.join('\n');
}
