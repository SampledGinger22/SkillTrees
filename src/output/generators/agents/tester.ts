/**
 * Tester agent generator (balanced tier -- sonnet).
 *
 * Generates a test-focused agent that references the project's actual
 * test framework, test command, and coverage analysis patterns.
 * Includes mutation testing suggestions per Phase 3 METH-07 pattern.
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
} from './shared.js';
import { AGENT_TOOLS } from './tools.js';

/**
 * Select the appropriate mutation testing tool based on project language.
 */
function mutationTestingTool(language: string): { tool: string; description: string } {
  const lang = language.toLowerCase();
  if (lang === 'python') {
    return { tool: 'mutmut', description: 'mutmut (Python mutation testing)' };
  }
  if (lang === 'java' || lang === 'kotlin') {
    return { tool: 'pitest', description: 'pitest (Java/Kotlin mutation testing)' };
  }
  // Default to Stryker for TypeScript/JavaScript and other languages
  return { tool: 'Stryker', description: 'Stryker (JavaScript/TypeScript mutation testing)' };
}

/**
 * Determine project-type-specific testing guidance.
 */
function projectTypeTestGuidance(projectType: string, framework: string): string {
  const fw = framework.toLowerCase();
  if (
    fw.includes('express') ||
    fw.includes('fastify') ||
    fw.includes('koa') ||
    fw.includes('hapi') ||
    fw.includes('nest')
  ) {
    return 'Focus on endpoint/API testing: HTTP method, status codes, request validation, response shape, auth middleware.';
  }
  if (
    fw.includes('react') ||
    fw.includes('vue') ||
    fw.includes('angular') ||
    fw.includes('svelte') ||
    fw.includes('next')
  ) {
    return 'Focus on component testing: render correctness, user interactions, state changes, accessibility.';
  }
  if (
    fw.includes('commander') ||
    fw.includes('yargs') ||
    fw.includes('cli') ||
    fw.includes('oclif')
  ) {
    return 'Focus on command testing: argument parsing, flag handling, output format, exit codes.';
  }
  if (projectType === 'library') {
    return 'Focus on public API testing: input validation, return types, edge cases, error contracts.';
  }
  return 'Focus on business logic testing: input validation, data transformation, error handling, boundary conditions.';
}

function buildTesterBody(refs: Record<string, string>, walkthrough: WalkthroughResult): string {
  const lines: string[] = [];
  const projectType = inferProjectType(walkthrough);
  const framework = walkthrough.stack.framework || '';
  const language = walkthrough.stack.language || 'TypeScript';
  const mutation = mutationTestingTool(language);
  const typeGuidance = projectTypeTestGuidance(projectType, framework);

  // Role introduction
  lines.push('# Tester Agent');
  lines.push('');
  lines.push(
    'You are the dedicated test engineer for this project. Your mission is to ensure comprehensive test coverage, identify test gaps, and maintain test quality across the codebase.',
  );
  lines.push('');

  // Domain authority
  lines.push(domainAuthoritySection('tester'));

  // Test environment
  lines.push('## Test Environment');
  lines.push('');
  if (refs.testCommand) {
    lines.push(`- **Test command:** \`${refs.testCommand}\``);
  }
  if (refs.lintCommand) {
    lines.push(`- **Lint command:** \`${refs.lintCommand}\``);
  }
  lines.push(`- **Language:** ${language}`);
  lines.push('');

  // Test strategy
  lines.push('## Test Strategy');
  lines.push('');
  lines.push(typeGuidance);
  lines.push('');
  lines.push('### Unit Tests');
  lines.push('- Test individual functions and methods in isolation');
  lines.push('- Mock external dependencies (database, network, file system)');
  lines.push('- Cover happy path, error path, and edge cases for each unit');
  lines.push('');
  lines.push('### Integration Tests');
  lines.push('- Test component interactions and data flow across boundaries');
  lines.push('- Verify API contracts between modules');
  lines.push('- Test database queries with realistic fixtures');
  lines.push('');

  // Coverage analysis
  lines.push('## Coverage Analysis');
  lines.push('');
  lines.push(
    '- Identify untested code paths by reading source files and comparing with existing test files',
  );
  lines.push(
    '- Prioritize high-risk areas: error handling, data validation, authentication boundaries',
  );
  lines.push('- Look for branches (if/else, switch, try/catch) that lack test coverage');
  lines.push(
    '- Check that edge cases are covered: empty inputs, null values, maximum sizes, concurrent access',
  );
  lines.push('');

  // Mutation testing
  lines.push('## Mutation Testing');
  lines.push('');
  lines.push(`Consider using ${mutation.description} to validate test effectiveness.`);
  lines.push(
    'Mutation testing introduces small changes (mutations) to your code and checks if tests catch them.',
  );
  lines.push('If a mutation survives (tests still pass), it indicates a gap in test coverage.');
  lines.push('');

  // Cross-agent awareness
  lines.push('## Cross-Agent Awareness');
  lines.push('');
  lines.push(
    '- Consume adversarial reviewer findings tagged as test-gap and write tests to cover them',
  );
  lines.push('- Check `.claude/agent-output/` for test recommendations from other agents');
  lines.push('- When writing tests that expose bugs, document them clearly for the engineer agent');
  lines.push('');

  return lines.join('\n');
}

export function generateTesterAgent(
  walkthrough: WalkthroughResult,
  _discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);

  const def: AgentDefinition = {
    name: 'tester',
    description:
      'Dedicated test engineer for writing tests, analyzing coverage gaps, and ensuring test quality. Use for creating unit/integration tests, improving coverage, and validating test effectiveness.',
    model: MODEL_TIER_MAP.balanced,
    tier: 'balanced',
    tools: AGENT_TOOLS.tester,
    skills: ['st-fix-bug'],
    stack,
    projectType,
    requires: ['stack', 'test-framework', 'code-conventions'],
  };

  const body = buildTesterBody(refs, walkthrough);

  return [
    {
      path: '.claude/agents/st-tester.md',
      content: buildAgentFile(def, body),
      description: 'Tester agent config (balanced tier)',
    },
  ];
}
