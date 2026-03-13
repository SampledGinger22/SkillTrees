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

  it('includes .claude/maps/ refresh instruction in knowledgeValidation', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('.claude/maps/');
    expect(skill.content).toContain('skilltrees refresh');
  });

  it('Submit phase includes pre-push skilltrees refresh instruction', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    // The refresh instruction should appear in the Submit phase
    const submitIdx = skill.content.indexOf('## Phase: Submit');
    const submitSection = skill.content.slice(submitIdx);
    expect(submitSection).toContain('skilltrees refresh');
  });

  it('pre-push refresh appears before Push branch to remote instruction in Submit phase', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    const submitIdx = skill.content.indexOf('## Phase: Submit');
    const submitSection = skill.content.slice(submitIdx);
    const refreshPos = submitSection.indexOf('skilltrees refresh');
    const pushPos = submitSection.indexOf('Push branch to remote');
    expect(refreshPos).toBeGreaterThan(-1);
    expect(pushPos).toBeGreaterThan(-1);
    expect(refreshPos).toBeLessThan(pushPos);
  });

  it('gate count remains 1 and phase count remains 4', () => {
    const files = generateCreatePrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('gate-count: 1');
    expect(skill.content).toContain('phase-count: 4');
  });
});
