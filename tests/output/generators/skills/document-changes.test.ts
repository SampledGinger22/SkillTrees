import { describe, it, expect } from 'vitest';
import { generateDocumentChangesSkill } from '../../../../src/output/generators/skills/document-changes.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateDocumentChangesSkill', () => {
  it('returns exactly 2 GeneratedFiles', () => {
    const files = generateDocumentChangesSkill(makeWalkthrough(), makeDiscussion());
    expect(files).toHaveLength(2);
  });

  it('produces SKILL.md at skills/st-document-changes/SKILL.md', () => {
    const files = generateDocumentChangesSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-document-changes/SKILL.md');
    expect(skill).toBeDefined();
    expect(skill!.content).toContain('# /st:document-changes');
  });

  it('produces RUNBOOK.md at skills/st-document-changes/RUNBOOK.md', () => {
    const files = generateDocumentChangesSkill(makeWalkthrough(), makeDiscussion());
    const runbook = files.find((f) => f.path === 'skills/st-document-changes/RUNBOOK.md');
    expect(runbook).toBeDefined();
    expect(runbook!.content).toContain('Runbook');
  });

  it('has 4 phases: Audit, Draft, Review, Publish', () => {
    const files = generateDocumentChangesSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-document-changes/SKILL.md')!;
    expect(skill.content).toContain('## Phase: Audit');
    expect(skill.content).toContain('## Phase: Draft');
    expect(skill.content).toContain('## Phase: Review');
    expect(skill.content).toContain('## Phase: Publish');
  });

  it('has exactly 2 CHECKPOINTs (after Draft and Publish)', () => {
    const files = generateDocumentChangesSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-document-changes/SKILL.md')!;
    const checkpoints = skill.content.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toHaveLength(2);
  });

  it('has gate-count: 2 in frontmatter', () => {
    const files = generateDocumentChangesSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-document-changes/SKILL.md')!;
    expect(skill.content).toContain('gate-count: 2');
  });

  it('covers changelog, ADR, inline comments, and PR descriptions', () => {
    const files = generateDocumentChangesSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-document-changes/SKILL.md')!;
    const lower = skill.content.toLowerCase();
    expect(lower).toContain('changelog');
    expect(lower).toContain('adr');
    expect(lower).toContain('inline comment');
    expect(lower).toContain('pr description');
  });

  it('requires git-conventions and discussion.conventions', () => {
    const files = generateDocumentChangesSkill(makeWalkthrough(), makeDiscussion());
    const skill = files.find((f) => f.path === 'skills/st-document-changes/SKILL.md')!;
    expect(skill.content).toContain('requires: [git-conventions, discussion.conventions]');
  });
});
