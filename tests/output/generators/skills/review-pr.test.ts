import { describe, it, expect } from 'vitest';
import { generateReviewPrSkill } from '../../../../src/output/generators/skills/review-pr.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateReviewPrSkill', () => {
  it('returns exactly 2 GeneratedFiles', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    expect(files).toHaveLength(2);
  });

  it('produces SKILL.md at skills/st-review-pr/SKILL.md', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md');
    expect(skill).toBeDefined();
    expect(skill!.content).toContain('# /st:review-pr');
  });

  it('produces RUNBOOK.md at skills/st-review-pr/RUNBOOK.md', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const runbook = files.find((f) => f.path === 'skills/st-review-pr/RUNBOOK.md');
    expect(runbook).toBeDefined();
    expect(runbook!.content).toContain('Runbook');
  });

  it('has 4 phases: Understand, Analyze, Assess, Report', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    expect(skill.content).toContain('## Phase: Understand');
    expect(skill.content).toContain('## Phase: Analyze');
    expect(skill.content).toContain('## Phase: Assess');
    expect(skill.content).toContain('## Phase: Report');
  });

  it('has exactly 1 CHECKPOINT (after Report)', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    const checkpoints = skill.content.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toHaveLength(1);
  });

  it('has gate-count: 1 in frontmatter', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    expect(skill.content).toContain('gate-count: 1');
  });

  it('mentions security checks in Analyze phase', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    expect(skill.content.toLowerCase()).toContain('security');
  });

  it('mentions convention adherence in Analyze phase', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    expect(skill.content.toLowerCase()).toContain('convention');
  });

  it('includes structural strategy lines when patterns are adopted', () => {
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
    const files = generateReviewPrSkill(wt, makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    expect(skill.content).toContain('Repository Pattern');
  });

  it('includes compliance checks when frameworks are specified', () => {
    const disc = makeDiscussion({
      compliance: {
        frameworks: ['SOC2', 'HIPAA'],
        consequences: [],
        customRequirements: '',
      },
    });
    const files = generateReviewPrSkill(makeWalkthrough(), disc);
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    expect(skill.content).toContain('SOC2');
    expect(skill.content).toContain('HIPAA');
  });

  it('requires stack, git-conventions, and discussion.conventions', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    expect(skill.content).toContain('requires: [stack, git-conventions, discussion.conventions]');
  });

  it('includes knowledge validation for architecture, conventions, and best-practices', () => {
    const files = generateReviewPrSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-review-pr/SKILL.md')!;
    expect(skill.content).toContain('.claude/docs/architecture/');
    expect(skill.content).toContain('.claude/docs/conventions/');
    expect(skill.content).toContain('.claude/docs/best-practices/');
  });
});
