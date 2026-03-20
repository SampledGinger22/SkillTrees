import { describe, it, expect } from 'vitest';
import {
  buildFrontmatter,
  buildSkillFile,
  buildRunbook,
  projectReferences,
  structuralStrategyLines,
  buildStackArray,
  inferProjectType,
  type SkillDefinition,
} from '../../../../src/output/generators/skills/shared.js';
import {
  SKILL_GENERATORS,
  generateSelectedSkills,
} from '../../../../src/output/generators/skills/index.js';
import type { SkillName } from '../../../../src/shared/types.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

function makeDefinition(overrides?: Partial<SkillDefinition>): SkillDefinition {
  return {
    name: 'fix-bug' as SkillName,
    description: 'Diagnose and fix a bug in the codebase',
    phases: [
      {
        name: 'Understand',
        goal: 'Reproduce and understand the bug',
        instructions: ['Read the bug description'],
        successCriteria: ['Root cause identified'],
        gateAfter: true,
      },
      {
        name: 'Implement',
        goal: 'Apply the fix',
        instructions: ['Make minimal change'],
        successCriteria: ['Fix applied'],
      },
      {
        name: 'Verify',
        goal: 'Confirm the fix works',
        instructions: ['Run tests'],
        successCriteria: ['All tests pass'],
        gateAfter: true,
      },
    ],
    gateCount: 2,
    projectType: 'api',
    stack: ['typescript', 'express', 'node.js'],
    requires: ['stack', 'git-conventions'],
    knowledgeValidation: ['.claude/docs/architecture/', '.claude/docs/conventions/code-style.md'],
    ...overrides,
  };
}

describe('buildFrontmatter', () => {
  it('produces YAML frontmatter with all 10 required fields', () => {
    const def = makeDefinition();
    const result = buildFrontmatter(def);
    expect(result).toMatch(/^---\n/);
    expect(result).toMatch(/\n---$/);
    expect(result).toContain('name: fix-bug');
    expect(result).toContain('description: Diagnose and fix a bug in the codebase');
    expect(result).toContain('version: 1.0.0');
    expect(result).toContain('generated-by: skilltrees');
    expect(result).toMatch(/generated-at: \d{4}-\d{2}-\d{2}/);
    expect(result).toContain('stack: [typescript, express, node.js]');
    expect(result).toContain('project-type: api');
    expect(result).toContain('requires: [stack, git-conventions]');
    expect(result).toContain('phase-count: 3');
    expect(result).toContain('gate-count: 2');
  });
});

describe('buildSkillFile', () => {
  it('produces markdown with frontmatter, title, description', () => {
    const def = makeDefinition();
    const result = buildSkillFile(def);
    expect(result).toContain('---');
    expect(result).toContain('# /st:fix-bug');
    expect(result).toContain('Diagnose and fix a bug in the codebase');
  });

  it('includes Before You Begin knowledge validation section', () => {
    const def = makeDefinition();
    const result = buildSkillFile(def);
    expect(result).toContain('## Before You Begin');
    expect(result).toContain('1. Read `.claude/docs/architecture/`. State what you learned.');
    expect(result).toContain(
      '2. Read `.claude/docs/conventions/code-style.md`. State what you learned.',
    );
  });

  it('includes all phases with instructions and success criteria', () => {
    const def = makeDefinition();
    const result = buildSkillFile(def);
    expect(result).toContain('## Phase: Understand');
    expect(result).toContain('**Goal:** Reproduce and understand the bug');
    expect(result).toContain('- Read the bug description');
    expect(result).toContain('**Success criteria:**');
    expect(result).toContain('- Root cause identified');
  });

  it('includes CHECKPOINT markers after phases with gateAfter=true', () => {
    const def = makeDefinition();
    const result = buildSkillFile(def);
    const checkpoints = result.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toHaveLength(2);
  });

  it('throws if gate count does not match phases with gateAfter=true', () => {
    const def = makeDefinition({ gateCount: 1 });
    expect(() => buildSkillFile(def)).toThrow();
  });

  it('does not throw when gate count matches', () => {
    const def = makeDefinition({ gateCount: 2 });
    expect(() => buildSkillFile(def)).not.toThrow();
  });
});

describe('buildRunbook', () => {
  it('produces markdown with same frontmatter as skill file', () => {
    const def = makeDefinition();
    const result = buildRunbook(def);
    expect(result).toContain('---');
    expect(result).toContain('name: fix-bug');
    expect(result).toContain('gate-count: 2');
  });

  it('includes Runbook title', () => {
    const def = makeDefinition();
    const result = buildRunbook(def);
    expect(result).toContain('# /st:fix-bug Runbook');
  });

  it('includes TL;DR section', () => {
    const def = makeDefinition();
    const result = buildRunbook(def);
    expect(result).toContain('## TL;DR');
    expect(result).toContain('**What it does:**');
    expect(result).toContain('**When to use:**');
    expect(result).toContain('**Expected inputs:**');
    expect(result).toContain('**Expected outputs:**');
  });

  it('includes Detailed Process section with numbered phases', () => {
    const def = makeDefinition();
    const result = buildRunbook(def);
    expect(result).toContain('## Detailed Process');
    expect(result).toContain('### 1. Understand');
    expect(result).toContain('### 2. Implement');
    expect(result).toContain('### 3. Verify');
  });
});

describe('projectReferences', () => {
  it('extracts test, lint, build commands from walkthrough', () => {
    const wt = makeWalkthrough();
    const refs = projectReferences(wt);
    expect(refs.testCommand).toBe('npm test');
    expect(refs.lintCommand).toBe('npm run lint');
    expect(refs.buildCommand).toBe('npm run build');
  });

  it('extracts naming and quotes conventions', () => {
    const wt = makeWalkthrough();
    const refs = projectReferences(wt);
    expect(refs.naming).toBe('camelCase');
    expect(refs.quotes).toBe('single');
  });

  it('extracts commit format and branch naming', () => {
    const wt = makeWalkthrough();
    const refs = projectReferences(wt);
    expect(refs.commitFormat).toBe('conventional-commits');
    expect(refs.branchNaming).toBe('type/description');
  });

  it('returns empty strings for missing values', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        runtime: 'Node.js',
        allDetections: [],
        confidence: {},
      },
    });
    const refs = projectReferences(wt);
    expect(refs.testCommand).toBe('');
    expect(refs.lintCommand).toBe('');
    expect(refs.buildCommand).toBe('');
  });
});

describe('structuralStrategyLines', () => {
  it('returns empty array when no patterns adopted and no opt-in', () => {
    const wt = makeWalkthrough({
      patterns: { adopted: [], rejected: [], confirmed: [] },
    });
    const disc = makeDiscussion();
    const lines = structuralStrategyLines(wt, disc);
    expect(lines).toEqual([]);
  });

  it('returns lines for adopted patterns', () => {
    const wt = makeWalkthrough({
      patterns: {
        adopted: [
          {
            name: 'Repository Pattern',
            description: 'Data access through repository classes',
            adoptionRate: 0.85,
            adherentFiles: ['src/repos/user.ts'],
            nonAdherentFiles: [],
          },
        ],
        rejected: [],
        confirmed: [],
      },
    });
    const disc = makeDiscussion();
    const lines = structuralStrategyLines(wt, disc);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.some((l) => l.includes('Repository Pattern'))).toBe(true);
  });

  it('returns lines for user-opted-in principles from discussion', () => {
    const wt = makeWalkthrough({
      patterns: { adopted: [], rejected: [], confirmed: [] },
    });
    const disc = makeDiscussion({
      conventions: {
        approvalProcess: '1 approval required',
        ticketWorkflow: 'Jira board',
        namingStandards: 'camelCase for code, kebab-case for files',
        additionalConventions: 'Follow SOLID principles',
      },
    });
    const lines = structuralStrategyLines(wt, disc);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.some((l) => l.toLowerCase().includes('solid'))).toBe(true);
  });
});

describe('buildStackArray', () => {
  it('extracts language, framework, runtime filtering out empty values', () => {
    const wt = makeWalkthrough();
    const stack = buildStackArray(wt);
    expect(stack).toContain('typescript');
    expect(stack).toContain('express');
    expect(stack).toContain('node.js');
  });

  it('filters out undefined framework', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'Python',
        runtime: 'CPython',
        allDetections: [],
        confidence: {},
      },
    });
    const stack = buildStackArray(wt);
    expect(stack).toEqual(['python', 'cpython']);
  });
});

describe('inferProjectType', () => {
  it('returns projectType from stack if present', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        runtime: 'Node.js',
        framework: 'Express',
        projectType: 'api',
        allDetections: [],
        confidence: {},
      },
    });
    expect(inferProjectType(wt)).toBe('api');
  });

  it('infers api from Express/Fastify/Koa frameworks', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        runtime: 'Node.js',
        framework: 'Express',
        allDetections: [],
        confidence: {},
      },
    });
    expect(inferProjectType(wt)).toBe('api');
  });

  it('infers ui-app from React/Vue/Angular/Next frameworks', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        runtime: 'Node.js',
        framework: 'React',
        allDetections: [],
        confidence: {},
      },
    });
    expect(inferProjectType(wt)).toBe('ui-app');
  });

  it('infers cli from commander/yargs frameworks', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        runtime: 'Node.js',
        framework: 'Commander',
        allDetections: [],
        confidence: {},
      },
    });
    expect(inferProjectType(wt)).toBe('cli');
  });

  it('returns unknown for no confident match', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        runtime: 'Node.js',
        allDetections: [],
        confidence: {},
      },
    });
    expect(inferProjectType(wt)).toBe('unknown');
  });
});

describe('SKILL_GENERATORS registry', () => {
  it('has exactly 8 entries', () => {
    expect(Object.keys(SKILL_GENERATORS)).toHaveLength(8);
  });

  it('maps all 8 skill names', () => {
    const expectedSkills: SkillName[] = [
      'fix-bug',
      'add-feature',
      'add-integration',
      'create-pr',
      'review-pr',
      'document-changes',
      'spec',
      'health',
    ];
    for (const skill of expectedSkills) {
      expect(SKILL_GENERATORS).toHaveProperty(skill);
      expect(typeof SKILL_GENERATORS[skill]).toBe('function');
    }
  });

  it('all generators return GeneratedFile arrays with content', () => {
    const wt = makeWalkthrough();
    const disc = makeDiscussion();
    for (const gen of Object.values(SKILL_GENERATORS)) {
      const result = gen(wt, disc);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    }
  });
});

describe('generateSelectedSkills', () => {
  it('dispatches to selected generators and accumulates results', () => {
    const wt = makeWalkthrough();
    const disc = makeDiscussion();
    // With placeholder generators, result should be empty arrays
    const result = generateSelectedSkills(['fix-bug', 'health'], wt, disc);
    expect(Array.isArray(result)).toBe(true);
  });

  it('silently skips unknown skill names', () => {
    const wt = makeWalkthrough();
    const disc = makeDiscussion();
    const result = generateSelectedSkills(
      ['fix-bug', 'unknown-skill' as unknown as SkillName],
      wt,
      disc,
    );
    expect(Array.isArray(result)).toBe(true);
  });

  it('returns empty array for empty selection', () => {
    const wt = makeWalkthrough();
    const disc = makeDiscussion();
    const result = generateSelectedSkills([], wt, disc);
    expect(result).toEqual([]);
  });
});
