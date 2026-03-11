import { describe, it, expect } from 'vitest';
import { generateCreatePrSkill } from '../../../../src/output/generators/skills/create-pr.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateCreatePrSkill', () => {
  it('returns exactly 2 GeneratedFiles', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    expect(files).toHaveLength(2);
  });

  it('produces SKILL.md at skills/st-create-pr/SKILL.md', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md');
    expect(skill).toBeDefined();
    expect(skill!.content).toContain('# /st:create-pr');
  });

  it('produces RUNBOOK.md at skills/st-create-pr/RUNBOOK.md', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const runbook = files.find((f) => f.path === 'skills/st-create-pr/RUNBOOK.md');
    expect(runbook).toBeDefined();
    expect(runbook!.content).toContain('Runbook');
  });

  it('has 4 phases: Prepare, Structure, Describe, Submit', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('## Phase: Prepare');
    expect(skill.content).toContain('## Phase: Structure');
    expect(skill.content).toContain('## Phase: Describe');
    expect(skill.content).toContain('## Phase: Submit');
  });

  it('has exactly 1 CHECKPOINT (after Describe)', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    const checkpoints = skill.content.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toHaveLength(1);
  });

  it('has gate-count: 1 in frontmatter', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('gate-count: 1');
  });

  it('references branch naming pattern from walkthrough', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('type/description');
  });

  it('references commit format from walkthrough', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('conventional-commits');
  });

  it('includes knowledge validation for conventions', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('.claude/docs/conventions/');
  });

  it('requires git-conventions', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('requires: [git-conventions]');
  });
});
