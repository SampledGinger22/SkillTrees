import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

// Type imports for compile-time checks
import type { AgentName } from '../../../../src/shared/types.js';

// Implementation imports
import {
  AgentDefinition,
  MODEL_TIER_MAP,
  buildAgentFrontmatter,
  buildAgentFile,
  domainAuthoritySection,
  budgetTierSection,
} from '../../../../src/output/generators/agents/shared.js';
import { AGENT_TOOLS } from '../../../../src/output/generators/agents/tools.js';

function makeAgentDef(overrides?: Partial<AgentDefinition>): AgentDefinition {
  return {
    name: 'engineer',
    description: 'Principal engineer for implementation',
    model: 'opus',
    tier: 'quality',
    tools: ['Read', 'Glob', 'Grep', 'Bash', 'Write', 'Edit'],
    stack: ['typescript', 'express', 'node.js'],
    projectType: 'api',
    requires: ['stack', 'git-conventions'],
    ...overrides,
  };
}

describe('AgentName type', () => {
  it('covers all 8 agent names', () => {
    const allAgents: AgentName[] = [
      'engineer',
      'tester',
      'qa',
      'security',
      'tpm',
      'support',
      'pr-reviewer',
      'adversarial',
    ];
    expect(allAgents).toHaveLength(8);
  });
});

describe('MODEL_TIER_MAP', () => {
  it('maps quality to opus', () => {
    expect(MODEL_TIER_MAP.quality).toBe('opus');
  });

  it('maps balanced to sonnet', () => {
    expect(MODEL_TIER_MAP.balanced).toBe('sonnet');
  });

  it('maps budget to haiku', () => {
    expect(MODEL_TIER_MAP.budget).toBe('haiku');
  });
});

describe('buildAgentFrontmatter', () => {
  it('produces YAML with all required fields', () => {
    const def = makeAgentDef();
    const result = buildAgentFrontmatter(def);

    expect(result).toMatch(/^---\n/);
    expect(result).toMatch(/\n---$/);
    expect(result).toContain('name: st-engineer');
    expect(result).toContain('description: Principal engineer for implementation');
    expect(result).toContain('model: opus');
    expect(result).toContain('generated-by: skilltrees');
    expect(result).toMatch(/generated-at: \d{4}-\d{2}-\d{2}/);
    expect(result).toContain('stack: [typescript, express, node.js]');
    expect(result).toContain('project-type: api');
    expect(result).toContain('requires: [stack, git-conventions]');
    expect(result).toContain('tier: quality');
  });

  it('uses comma-separated format for tools (not array syntax)', () => {
    const def = makeAgentDef();
    const result = buildAgentFrontmatter(def);

    // Must be comma-separated string, NOT YAML array
    expect(result).toContain('tools: Read, Glob, Grep, Bash, Write, Edit');
    expect(result).not.toMatch(/tools:\s*\[/);
  });

  it('includes disallowedTools when present', () => {
    const def = makeAgentDef({ disallowedTools: ['Write', 'Edit'] });
    const result = buildAgentFrontmatter(def);

    expect(result).toContain('disallowedTools: Write, Edit');
  });

  it('omits disallowedTools when empty or absent', () => {
    const def = makeAgentDef({ disallowedTools: [] });
    const result = buildAgentFrontmatter(def);

    expect(result).not.toContain('disallowedTools');
  });

  it('includes skills as YAML list when present', () => {
    const def = makeAgentDef({ skills: ['st-fix-bug', 'st-add-feature'] });
    const result = buildAgentFrontmatter(def);

    expect(result).toContain('skills:');
    expect(result).toContain('  - st-fix-bug');
    expect(result).toContain('  - st-add-feature');
  });

  it('omits skills when absent', () => {
    const def = makeAgentDef();
    const result = buildAgentFrontmatter(def);

    expect(result).not.toContain('skills:');
  });

  it('includes memory when set', () => {
    const def = makeAgentDef({ memory: 'project' });
    const result = buildAgentFrontmatter(def);

    expect(result).toContain('memory: project');
  });

  it('omits memory when absent', () => {
    const def = makeAgentDef();
    const result = buildAgentFrontmatter(def);

    expect(result).not.toContain('memory:');
  });
});

describe('buildAgentFile', () => {
  it('combines frontmatter + blank line + body', () => {
    const def = makeAgentDef();
    const body = '# Engineer Agent\n\nDo stuff.';
    const result = buildAgentFile(def, body);

    const frontmatter = buildAgentFrontmatter(def);
    expect(result).toBe(`${frontmatter}\n\n${body}`);
  });
});

describe('domainAuthoritySection', () => {
  const allAgents: AgentName[] = [
    'engineer',
    'tester',
    'qa',
    'security',
    'tpm',
    'support',
    'pr-reviewer',
    'adversarial',
  ];

  it('produces markdown with Authority & Boundaries heading', () => {
    const result = domainAuthoritySection('engineer');
    expect(result).toContain('## Authority & Boundaries');
  });

  it('includes agent-specific domain text for each agent', () => {
    for (const agent of allAgents) {
      const result = domainAuthoritySection(agent);
      expect(result).toContain('### Your Domain');
      // Each agent should have non-empty domain text
      expect(result.length).toBeGreaterThan(100);
    }
  });

  it('includes shared ground truth rules', () => {
    const result = domainAuthoritySection('engineer');
    expect(result).toContain('### Shared Ground Truth');
    expect(result).toContain('CLAUDE.md');
    expect(result).toContain('NEVER contradict');
    expect(result).toContain('outside your domain');
  });

  it('includes cross-domain deferral instruction', () => {
    const result = domainAuthoritySection('security');
    expect(result).toContain('Do NOT act on issues outside your domain');
  });
});

describe('budgetTierSection', () => {
  it('produces numbered steps with in-order preamble', () => {
    const result = budgetTierSection('Triage Process', ['Step A', 'Step B', 'Step C']);

    expect(result).toContain('## Triage Process');
    expect(result).toContain('Follow these steps IN ORDER. Do NOT skip steps.');
    expect(result).toContain('1. Step A');
    expect(result).toContain('2. Step B');
    expect(result).toContain('3. Step C');
  });
});

describe('AGENT_TOOLS', () => {
  it('gives engineer full tools (Read, Glob, Grep, Bash, Write, Edit)', () => {
    expect(AGENT_TOOLS.engineer).toEqual(['Read', 'Glob', 'Grep', 'Bash', 'Write', 'Edit']);
  });

  it('gives tester full tools', () => {
    expect(AGENT_TOOLS.tester).toEqual(['Read', 'Glob', 'Grep', 'Bash', 'Write', 'Edit']);
  });

  const readOnlyAgents: AgentName[] = [
    'qa',
    'security',
    'tpm',
    'support',
    'pr-reviewer',
    'adversarial',
  ];

  for (const agent of readOnlyAgents) {
    it(`gives ${agent} read-only tools (Read, Glob, Grep, Bash)`, () => {
      expect(AGENT_TOOLS[agent]).toEqual(['Read', 'Glob', 'Grep', 'Bash']);
    });
  }
});

describe('fixtures', () => {
  it('re-exports makeWalkthrough from skills fixtures', () => {
    const w = makeWalkthrough();
    expect(w.stack.language).toBe('TypeScript');
  });

  it('re-exports makeDiscussion from skills fixtures', () => {
    const d = makeDiscussion();
    expect(d.workflow.codeReviewProcess).toBe('PR review required');
  });
});
