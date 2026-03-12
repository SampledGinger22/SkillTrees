import { describe, it, expect } from 'vitest';
import { generateTesterAgent } from '../../../../src/output/generators/agents/tester.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateTesterAgent', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with correct path', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.claude/agents/st-tester.md');
  });

  it('frontmatter has model: sonnet and tier: balanced', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/^---\n/);
    expect(content).toContain('model: sonnet');
    expect(content).toContain('tier: balanced');
  });

  it('frontmatter has full tools (Write, Edit -- tester creates test files)', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Write');
    expect(content).toContain('Edit');
  });

  it('body references actual testCommand from walkthrough', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('npm test');
  });

  it('body contains test strategy sections (unit, integration, coverage)', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Test Strategy');
    expect(content).toMatch(/unit/i);
    expect(content).toMatch(/integration/i);
  });

  it('body includes mutation testing suggestion', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Mutation Testing');
    expect(content).toMatch(/stryker/i);
  });

  it('body references test gaps from scan data when available', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Cross-Agent Awareness');
    expect(content).toMatch(/test.gap/i);
  });

  it('skills include st-fix-bug', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('st-fix-bug');
  });

  it('has domain authority section', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Authority & Boundaries');
    expect(content).toContain('Your Domain');
  });

  it('includes coverage analysis section', () => {
    const files = generateTesterAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Coverage Analysis');
  });

  it('adapts test strategy to project type', () => {
    const apiWalkthrough = makeWalkthrough({
      stack: {
        ...makeWalkthrough().stack,
        framework: 'Express',
      },
    });
    const files = generateTesterAgent(apiWalkthrough, discussion);
    const content = files[0].content;
    // Should reference endpoint/API testing for Express projects
    expect(content).toMatch(/endpoint|API/i);
  });

  it('uses custom testCommand from walkthrough overrides', () => {
    const customWalkthrough = makeWalkthrough({
      stack: {
        ...makeWalkthrough().stack,
        testCommand: 'yarn test:ci',
      },
    });
    const files = generateTesterAgent(customWalkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('yarn test:ci');
  });
});
