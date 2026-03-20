import { describe, it, expect } from 'vitest';
import { generateHealthSkill } from '../../../../src/output/generators/skills/health.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateHealthSkill', () => {
  it('returns exactly 2 GeneratedFiles', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    expect(files).toHaveLength(2);
  });

  it('produces SKILL.md at skills/st-health/SKILL.md', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md');
    expect(skill).toBeDefined();
    expect(skill!.content).toContain('# /st:health');
  });

  it('produces RUNBOOK.md at skills/st-health/RUNBOOK.md', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const runbook = files.find((f) => f.path === 'skills/st-health/RUNBOOK.md');
    expect(runbook).toBeDefined();
    expect(runbook!.content).toContain('Runbook');
  });

  it('has 4 phases: Files, Patterns, Config, Report', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md')!;
    expect(skill.content).toContain('## Phase: Files');
    expect(skill.content).toContain('## Phase: Patterns');
    expect(skill.content).toContain('## Phase: Config');
    expect(skill.content).toContain('## Phase: Report');
  });

  it('has exactly 0 CHECKPOINTs (read-only audit)', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md')!;
    const checkpoints = skill.content.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toBeNull();
  });

  it('has gate-count: 0 in frontmatter', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md')!;
    expect(skill.content).toContain('gate-count: 0');
  });

  it('checks file validation (SkillTrees-generated files)', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md')!;
    const lower = skill.content.toLowerCase();
    expect(lower).toContain('claude.md');
    expect(lower).toContain('settings.json');
    expect(lower).toContain('skills/');
  });

  it('checks for pattern violations', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md')!;
    const lower = skill.content.toLowerCase();
    expect(lower).toContain('pattern');
    expect(lower).toContain('violation');
  });

  it('has Actions section with Phase 6 Jira placeholder', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md')!;
    expect(skill.content).toContain('## Actions');
    expect(skill.content).toContain('Phase 6');
  });

  it('requires stack, git-conventions, discussion.workflow, discussion.conventions', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md')!;
    expect(skill.content).toContain(
      'requires: [stack, git-conventions, discussion.workflow, discussion.conventions]',
    );
  });

  it('includes knowledge validation for .claude/docs/', () => {
    const files = generateHealthSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-health/SKILL.md')!;
    expect(skill.content).toContain('.claude/docs/');
  });
});
