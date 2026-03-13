import { describe, it, expect } from 'vitest';
import { generateAddIntegrationSkill } from '../../../../src/output/generators/skills/add-integration.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateAddIntegrationSkill', () => {
  it('returns exactly 2 GeneratedFiles', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    expect(files).toHaveLength(2);
  });

  it('generates SKILL.md at correct path', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    expect(files[0].path).toBe('skills/st-add-integration/SKILL.md');
  });

  it('generates RUNBOOK.md at correct path', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    expect(files[1].path).toBe('skills/st-add-integration/RUNBOOK.md');
  });

  it('SKILL.md has valid frontmatter with add-integration name', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toMatch(/^---\n/);
    expect(skill).toContain('name: add-integration');
    expect(skill).toContain('gate-count: 3');
    expect(skill).toContain('phase-count: 5');
  });

  it('SKILL.md has exactly 3 CHECKPOINT markers (highest risk skill)', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const checkpoints = files[0].content.match(/> \*\*CHECKPOINT\*\*/g);
    expect(checkpoints).toHaveLength(3);
  });

  it('SKILL.md has 5 phases: Discover, Contract, Implement, Harden, Deliver', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('## Phase: Discover');
    expect(skill).toContain('## Phase: Contract');
    expect(skill).toContain('## Phase: Implement');
    expect(skill).toContain('## Phase: Harden');
    expect(skill).toContain('## Phase: Deliver');
  });

  it('Harden phase covers error handling, retry logic, circuit breakers', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content.toLowerCase();
    expect(skill).toContain('error handling');
    expect(skill).toContain('retry');
    expect(skill).toContain('circuit breaker');
  });

  it('RUNBOOK.md contains TL;DR section', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const runbook = files[1].content;
    expect(runbook).toContain('## TL;DR');
    expect(runbook.toLowerCase()).toContain('integration');
  });

  it('includes knowledgeValidation paths in Before You Begin', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('## Before You Begin');
    expect(skill).toContain('.claude/docs/architecture/');
    expect(skill).toContain('.claude/docs/conventions/');
  });

  it('Contract phase covers interface/types and request/response shapes', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content.toLowerCase();
    expect(skill).toContain('interface');
    expect(skill).toContain('request');
    expect(skill).toContain('response');
  });

  it('includes .claude/maps/ refresh instruction in knowledgeValidation', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    expect(skill).toContain('.claude/maps/');
    expect(skill).toContain('skilltrees refresh');
  });

  it('.claude/maps/ item appears after existing knowledgeValidation items', () => {
    const files = generateAddIntegrationSkill(makeWalkthrough(), makeDiscussion());
    const skill = files[0].content;
    const conventionsPos = skill.indexOf('.claude/docs/conventions/');
    const mapsPos = skill.indexOf('.claude/maps/');
    expect(mapsPos).toBeGreaterThan(conventionsPos);
  });
});
