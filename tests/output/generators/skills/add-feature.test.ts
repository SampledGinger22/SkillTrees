import { describe, it, expect } from 'vitest';
import { generateAddFeatureSkill } from '../../../../src/output/generators/skills/add-feature.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateAddFeatureSkill', () => {
  it('returns exactly 2 GeneratedFiles', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    expect(files).toHaveLength(2);
  });

  it('generates SKILL.md at correct path', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    expect(files[0].path).toBe('skills/st-add-feature/SKILL.md');
  });

  it('generates RUNBOOK.md at correct path', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    expect(files[1].path).toBe('skills/st-add-feature/RUNBOOK.md');
  });

  it('SKILL.md has valid frontmatter with add-feature name', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toMatch(/^---\n/);
    expect(skill).toContain('name: add-feature');
    expect(skill).toContain('gate-count: 2');
    expect(skill).toContain('phase-count: 5');
  });

  it('SKILL.md has exactly 2 CHECKPOINT markers', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    const checkpoints = files[0].content.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toHaveLength(2);
  });

  it('SKILL.md has 5 phases: Spec, Design, Implement, Verify, Deliver', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('## Phase: Spec');
    expect(skill).toContain('## Phase: Design');
    expect(skill).toContain('## Phase: Implement');
    expect(skill).toContain('## Phase: Verify');
    expect(skill).toContain('## Phase: Deliver');
  });

  it('SKILL.md Verify phase includes mutation testing suggestion for TypeScript', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('Stryker');
  });

  it('SKILL.md references architecture docs in knowledgeValidation', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('.claude/docs/architecture/');
    expect(skill).toContain('.claude/docs/best-practices/');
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
    const files = generateAddFeatureSkill(wt, makeDiscussion());
    expect(files[0].content).toContain('Repository Pattern');
  });

  it('SKILL.md contains project-specific test command from walkthrough', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        framework: 'Express',
        runtime: 'Node.js',
        packageManager: 'npm',
        testCommand: 'npx jest --coverage',
        lintCommand: 'npm run lint',
        buildCommand: 'npm run build',
        devCommand: 'npm run dev',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateAddFeatureSkill(wt, makeDiscussion());
    expect(files[0].content).toContain('npx jest --coverage');
  });

  it('Spec phase references behavioral spec with inputs/outputs/edge cases', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    // The Spec phase should reference behavioral spec creation
    expect(skill.toLowerCase()).toContain('input');
    expect(skill.toLowerCase()).toContain('output');
    expect(skill.toLowerCase()).toContain('edge case');
  });

  it('includes .claude/maps/ refresh instruction in knowledgeValidation', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('.claude/maps/');
    expect(skill).toContain('skilltrees refresh');
  });

  it('.claude/maps/ item appears after existing knowledgeValidation items', () => {
    const files = generateAddFeatureSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    const bestPracticesPos = skill.indexOf('.claude/docs/best-practices/');
    const mapsPos = skill.indexOf('.claude/maps/');
    expect(mapsPos).toBeGreaterThan(bestPracticesPos);
  });
});
