/**
 * Wave parallelism documentation generator.
 *
 * Produces instruction-driven documentation for dependency graphs
 * and parallel execution of agent tasks. Uses Claude's native agent
 * spawning -- no custom task runner (per locked decision).
 */

import type { WalkthroughResult } from '../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../prompts/discussion/types.js';
import type { GeneratedFile } from './agents/shared.js';

/**
 * Generate wave parallelism documentation files.
 *
 * Returns a single reference doc at .claude/docs/parallelism/dependency-graph.md
 * describing task independence rules, agent parallelism guidance, dependency
 * graph format, execution instructions, and rollup summary format.
 */
export function generateWaveParallelismDocs(
  _walkthrough: WalkthroughResult,
  _discussion: DiscussionResult,
): GeneratedFile[] {
  const lines: string[] = [];

  lines.push('# Dependency Graph & Parallel Execution');
  lines.push('');
  lines.push('This document describes how to identify independent tasks and execute them');
  lines.push("in parallel using Claude's native agent spawning.");
  lines.push('');

  // Task Independence Rules
  lines.push('## Task Independence Rules');
  lines.push('');
  lines.push('Two tasks are **independent** when neither reads nor writes files that the other');
  lines.push('modifies. Use these patterns to determine independence:');
  lines.push('');
  lines.push('| Task A | Task B | Relationship |');
  lines.push('|--------|--------|-------------|');
  lines.push('| Bug fix on file X | Bug fix on file Y | **Parallel** (different files) |');
  lines.push(
    '| Feature implementation | Tests for same feature | **Sequential** (tests verify implementation) |',
  );
  lines.push('| PR review | Security review | **Parallel** (independent review concerns) |');
  lines.push('| Implementation | PR creation | **Sequential** (PR needs completed code) |');
  lines.push('| Documentation update | Linting fix | **Parallel** (different concerns) |');
  lines.push(
    '| Schema migration | Code using new schema | **Sequential** (code depends on schema) |',
  );
  lines.push('');
  lines.push('**Rule of thumb:** If tasks share no file dependencies and neither produces');
  lines.push('input for the other, they are independent and can run in parallel.');
  lines.push('');

  // Agent Parallelism
  lines.push('## Agent Parallelism');
  lines.push('');
  lines.push('Agents have natural dependency relationships based on their roles:');
  lines.push('');
  lines.push('| Agent A | Agent B | Relationship | Reason |');
  lines.push('|---------|---------|-------------|--------|');
  lines.push('| Tester | QA | **Sequential** | QA reviews tester output |');
  lines.push('| Security | PR Reviewer | **Parallel** | Independent review concerns |');
  lines.push('| Engineer | Tester | **Sequential** (same feature) | Tests verify implementation |');
  lines.push('| TPM | Support | **Parallel** | Independent operational concerns |');
  lines.push('| Engineer | Security | **Parallel** (different features) | No shared state |');
  lines.push('| Adversarial | Engineer | **Sequential** | Adversarial reviews engineer output |');
  lines.push(
    '| PR Reviewer | PR Feedback | **Sequential** | Feedback addresses reviewer comments |',
  );
  lines.push('');
  lines.push('**Key insight:** Agents reviewing the SAME artifact must be sequential.');
  lines.push(
    'Agents reviewing DIFFERENT artifacts or handling independent concerns can be parallel.',
  );
  lines.push('');

  // Dependency Graph Format
  lines.push('## Dependency Graph Format');
  lines.push('');
  lines.push('Represent tasks as nodes with `depends_on` edges. Each task node has:');
  lines.push('');
  lines.push('```');
  lines.push('Task: {name}');
  lines.push('  Agent: {assigned-agent}');
  lines.push('  Files: [{files-touched}]');
  lines.push('  Depends on: [{task-ids}]');
  lines.push('  Status: pending | running | complete');
  lines.push('```');
  lines.push('');
  lines.push('Tasks with empty `depends_on` lists (or whose dependencies are all `complete`)');
  lines.push('form the current **wave** -- they can all execute simultaneously.');
  lines.push('');
  lines.push('Example dependency graph:');
  lines.push('');
  lines.push('```');
  lines.push('Wave 1 (parallel):');
  lines.push('  T1: Implement auth module     [Engineer]  depends_on: []');
  lines.push('  T2: Update API documentation   [Support]   depends_on: []');
  lines.push('  T3: Security audit of payments [Security]  depends_on: []');
  lines.push('');
  lines.push('Wave 2 (parallel, after wave 1):');
  lines.push('  T4: Write auth tests           [Tester]    depends_on: [T1]');
  lines.push('  T5: Review auth PR             [PR Reviewer] depends_on: [T1]');
  lines.push('');
  lines.push('Wave 3 (after wave 2):');
  lines.push('  T6: QA validation              [QA]        depends_on: [T4]');
  lines.push('```');
  lines.push('');

  // Execution Instructions
  lines.push('## Execution Instructions');
  lines.push('');
  lines.push("When multiple tasks have no dependencies between them, use Claude's");
  lines.push('native agent spawning to run them in parallel. Each agent produces its');
  lines.push('own findings. Results roll up into a summary section.');
  lines.push('');
  lines.push('**Steps:**');
  lines.push('');
  lines.push('1. Build the dependency graph for all pending tasks');
  lines.push('2. Identify the current wave (all tasks with satisfied dependencies)');
  lines.push('3. Spawn one agent per task in the current wave');
  lines.push('4. Wait for all agents in the wave to complete');
  lines.push('5. Collect results from each agent');
  lines.push('6. Mark completed tasks and advance to the next wave');
  lines.push('7. Repeat until all tasks are complete');
  lines.push('');
  lines.push("**Important:** Do NOT build custom scheduling infrastructure. Use Claude's");
  lines.push('built-in agent spawning capabilities directly. The dependency graph is a');
  lines.push('planning tool, not a runtime infrastructure component.');
  lines.push('');

  // Rollup Summary Format
  lines.push('## Rollup Summary Format');
  lines.push('');
  lines.push('After all agents in a wave complete, combine their outputs into a rollup summary:');
  lines.push('');
  lines.push('```markdown');
  lines.push('## Wave {N} Results');
  lines.push('');
  lines.push('### {Agent Name}: {Task Name}');
  lines.push('- **Status:** complete | failed | blocked');
  lines.push('- **Files modified:** [list]');
  lines.push('- **Key findings:** [summary]');
  lines.push('- **Issues found:** [count] ([severity breakdown])');
  lines.push('');
  lines.push('### {Agent Name}: {Task Name}');
  lines.push('- **Status:** complete');
  lines.push('- ...');
  lines.push('');
  lines.push('### Wave Summary');
  lines.push('- Tasks completed: {N}/{total}');
  lines.push('- Issues requiring attention: [list]');
  lines.push('- Ready for next wave: yes/no');
  lines.push('```');
  lines.push('');
  lines.push("Each agent's section contains only that agent's perspective. The wave");
  lines.push('summary aggregates cross-cutting concerns for the orchestrator.');
  lines.push('');

  return [
    {
      path: '.claude/docs/parallelism/dependency-graph.md',
      content: lines.join('\n'),
      description: 'Wave parallelism and dependency graph documentation',
    },
  ];
}
