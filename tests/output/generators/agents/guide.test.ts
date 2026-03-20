import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';
import { generateGuide } from '../../../../src/output/generators/agents/guide.js';

describe('generateGuide', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns a single GeneratedFile with path .claude/agents/GUIDE.md', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.path).toBe('.claude/agents/GUIDE.md');
  });

  it('includes SkillTrees Agent Team title', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.content).toContain('# SkillTrees Agent Team');
  });

  it('includes intro mentioning 8 specialized agents', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.content).toContain('8 specialized');
  });

  it('includes Agent Overview section with table', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.content).toContain('## Agent Overview');
    // Table header columns
    expect(result.content).toContain('Agent');
    expect(result.content).toContain('Tier');
    expect(result.content).toContain('Model');
    expect(result.content).toContain('Description');
    expect(result.content).toContain('When to Use');
  });

  it('contains a section for each of the 8 agents in the table', () => {
    const result = generateGuide(walkthrough, discussion);
    const agentNames = [
      'engineer',
      'tester',
      'qa',
      'security',
      'tpm',
      'support',
      'pr-reviewer',
      'adversarial',
    ];
    for (const name of agentNames) {
      expect(result.content).toContain(`st-${name}`);
    }
  });

  it('includes Hierarchy section explaining domain authority model', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.content).toContain('## Hierarchy');
    expect(result.content).toContain('domain');
  });

  it('includes Model Tiers section with quality/balanced/budget', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.content).toContain('## Model Tiers');
    expect(result.content).toContain('opus');
    expect(result.content).toContain('sonnet');
    expect(result.content).toContain('haiku');
  });

  it('explains which agents are in which tier', () => {
    const result = generateGuide(walkthrough, discussion);
    // Quality tier agents
    expect(result.content).toContain('engineer');
    expect(result.content).toContain('adversarial');
    expect(result.content).toContain('security');
    expect(result.content).toContain('pr-reviewer');
    // Balanced
    expect(result.content).toContain('tester');
    expect(result.content).toContain('qa');
    // Budget
    expect(result.content).toContain('tpm');
    expect(result.content).toContain('support');
  });

  it('includes Overriding Model Tiers section', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.content).toContain('## Overriding Model Tiers');
    expect(result.content).toContain('model:');
  });

  it('includes Cross-Agent Workflow section', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.content).toContain('## Cross-Agent Workflow');
    expect(result.content).toContain('CLAUDE.md');
  });

  it('includes Review Settings section referencing review-settings.json', () => {
    const result = generateGuide(walkthrough, discussion);
    expect(result.content).toContain('## Review Settings');
    expect(result.content).toContain('review-settings.json');
  });
});
