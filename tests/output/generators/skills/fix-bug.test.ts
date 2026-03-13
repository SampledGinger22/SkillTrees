import { describe, it, expect } from 'vitest';
import { generateFixBugSkill } from '../../../../src/output/generators/skills/fix-bug.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateFixBugSkill', () => {
  it('returns exactly 2 GeneratedFiles', () => {
    const wt = makeWalkthrough();
    const disc = makeDiscussion();
    const files = generateFixBugSkill(wt, disc);
    expect(files).toHaveLength(2);
  });

  it('generates SKILL.md at correct path', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    expect(files[0].path).toBe('skills/st-fix-bug/SKILL.md');
  });

  it('generates RUNBOOK.md at correct path', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    expect(files[1].path).toBe('skills/st-fix-bug/RUNBOOK.md');
  });

  it('SKILL.md has valid frontmatter with fix-bug name', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toMatch(/^---\n/);
    expect(skill).toContain('name: fix-bug');
    expect(skill).toContain('gate-count: 2');
    expect(skill).toContain('phase-count: 5');
  });

  it('SKILL.md has exactly 2 CHECKPOINT markers', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    const checkpoints = files[0].content.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toHaveLength(2);
  });

  it('SKILL.md contains project-specific test command from walkthrough', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        framework: 'Express',
        runtime: 'Node.js',
        packageManager: 'npm',
        testCommand: 'npx vitest run',
        lintCommand: 'npm run lint',
        buildCommand: 'npm run build',
        devCommand: 'npm run dev',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateFixBugSkill(wt, makeDiscussion());
    expect(files[0].content).toContain('npx vitest run');
  });

  it('SKILL.md Verify phase includes mutation testing suggestion for TypeScript', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('Stryker');
  });

  it('SKILL.md Verify phase includes mutation testing suggestion for Python', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'Python',
        framework: 'Flask',
        runtime: 'CPython',
        testCommand: 'pytest',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateFixBugSkill(wt, makeDiscussion());
    expect(files[0].content).toContain('mutmut');
  });

  it('SKILL.md Verify phase includes mutation testing suggestion for Java', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'Java',
        framework: 'Spring',
        runtime: 'JVM',
        testCommand: 'mvn test',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateFixBugSkill(wt, makeDiscussion());
    expect(files[0].content).toContain('pitest');
  });

  it('RUNBOOK.md contains TL;DR section mentioning diagnose and fix bugs', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    const runbook = files[1].content;
    expect(runbook).toContain('## TL;DR');
    expect(runbook.toLowerCase()).toContain('diagnose');
    expect(runbook.toLowerCase()).toContain('fix');
  });

  it('SKILL.md has 5 phases: Understand, Plan, Implement, Verify, Deliver', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('## Phase: Understand');
    expect(skill).toContain('## Phase: Plan');
    expect(skill).toContain('## Phase: Implement');
    expect(skill).toContain('## Phase: Verify');
    expect(skill).toContain('## Phase: Deliver');
  });

  it('includes structural strategy lines when adopted patterns exist', () => {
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
    const files = generateFixBugSkill(wt, makeDiscussion());
    expect(files[0].content).toContain('Repository Pattern');
  });

  it('includes knowledgeValidation paths in Before You Begin', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('## Before You Begin');
    expect(skill).toContain('.claude/docs/architecture/');
    expect(skill).toContain('.claude/docs/conventions/code-style.md');
  });

  it('includes .claude/maps/ refresh instruction in knowledgeValidation', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('.claude/maps/');
    expect(skill).toContain('skilltrees refresh');
  });

  it('.claude/maps/ item appears after existing knowledgeValidation items', () => {
    const files = generateFixBugSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    const architecturePos = skill.indexOf('.claude/docs/architecture/');
    const mapsPos = skill.indexOf('.claude/maps/');
    expect(mapsPos).toBeGreaterThan(architecturePos);
  });
});
