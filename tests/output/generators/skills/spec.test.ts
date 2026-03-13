import { describe, it, expect } from 'vitest';
import { generateSpecSkill } from '../../../../src/output/generators/skills/spec.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateSpecSkill', () => {
  it('returns exactly 2 GeneratedFiles', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    expect(files).toHaveLength(2);
  });

  it('generates SKILL.md at correct path', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    expect(files[0].path).toBe('skills/st-spec/SKILL.md');
  });

  it('generates RUNBOOK.md at correct path', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    expect(files[1].path).toBe('skills/st-spec/RUNBOOK.md');
  });

  it('SKILL.md has valid frontmatter with spec name', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toMatch(/^---\n/);
    expect(skill).toContain('name: spec');
    expect(skill).toContain('gate-count: 1');
    expect(skill).toContain('phase-count: 4');
  });

  it('SKILL.md has exactly 1 CHECKPOINT marker (after Review)', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const checkpoints = files[0].content.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toHaveLength(1);
  });

  it('SKILL.md has 4 phases: Understand, Define, Review, Finalize', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('## Phase: Understand');
    expect(skill).toContain('## Phase: Define');
    expect(skill).toContain('## Phase: Review');
    expect(skill).toContain('## Phase: Finalize');
  });

  it('Define phase covers inputs, outputs, edge cases, failure modes', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content.toLowerCase();
    expect(skill).toContain('input');
    expect(skill).toContain('output');
    expect(skill).toContain('edge case');
    expect(skill).toContain('failure mode');
  });

  it('addresses METH-01 (spec crystallization: behavioral spec before implementation)', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content.toLowerCase();
    expect(skill).toContain('behavioral spec');
  });

  it('RUNBOOK.md contains TL;DR section mentioning spec', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const runbook = files[1].content;
    expect(runbook).toContain('## TL;DR');
    expect(runbook.toLowerCase()).toContain('spec');
  });

  it('includes knowledgeValidation in Before You Begin', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('## Before You Begin');
    expect(skill).toContain('.claude/docs/architecture/');
  });

  it('includes .claude/maps/ refresh instruction in knowledgeValidation', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('.claude/maps/');
    expect(skill).toContain('skilltrees refresh');
  });

  it('.claude/maps/ item appears after existing knowledgeValidation items', () => {
    const files = generateSpecSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    const architecturePos = skill.indexOf('.claude/docs/architecture/');
    const mapsPos = skill.indexOf('.claude/maps/');
    expect(mapsPos).toBeGreaterThan(architecturePos);
  });
});
