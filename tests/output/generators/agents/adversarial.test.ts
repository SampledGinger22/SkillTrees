import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';
import { generateAdversarialAgent } from '../../../../src/output/generators/agents/adversarial.js';

describe('generateAdversarialAgent', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with path .claude/agents/st-adversarial.md', () => {
    const files = generateAdversarialAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.claude/agents/st-adversarial.md');
  });

  it('frontmatter has model: opus, tier: quality, read-only tools', () => {
    const files = generateAdversarialAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('model: opus');
    expect(content).toContain('tier: quality');
    expect(content).toContain('tools: Read, Glob, Grep, Bash');
    expect(content).not.toMatch(/tools:.*Write/);
  });

  it('body contains "find the flaw" explicit instruction (METH-02)', () => {
    const files = generateAdversarialAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/find.*(the )?flaw/i);
    expect(content).toMatch(/rubber.stamp/i);
  });

  it('body describes 3-round internal cap workflow', () => {
    const files = generateAdversarialAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Internal Review Workflow');
    expect(content).toContain('Round 1');
    expect(content).toContain('Round 2');
    expect(content).toContain('Round 3');
  });

  it('body describes 3-round external cycle for CodeRabbit/GitHub feedback', () => {
    const files = generateAdversarialAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## External Review Workflow');
    expect(content).toMatch(/CodeRabbit|GitHub/);
  });

  it('body references .claude/review-settings.json for convergence criteria', () => {
    const files = generateAdversarialAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('review-settings.json');
  });

  it('body contains finding categorization (spec-flaw, test-gap, implementation-bug, convention-violation) (METH-04)', () => {
    const files = generateAdversarialAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('spec-flaw');
    expect(content).toContain('test-gap');
    expect(content).toContain('implementation-bug');
    expect(content).toContain('convention-violation');
  });

  it('body contains auto-routing instruction for findings', () => {
    const files = generateAdversarialAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/auto.?rout/i);
  });
});
