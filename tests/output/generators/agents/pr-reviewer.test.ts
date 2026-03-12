import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';
import { generatePrReviewerAgent } from '../../../../src/output/generators/agents/pr-reviewer.js';

describe('generatePrReviewerAgent', () => {
  const walkthrough = makeWalkthrough({
    patterns: {
      adopted: [
        { name: 'Barrel Exports', description: 'index.ts re-exports', adoptionRate: 0.9 },
      ],
      rejected: [],
      confirmed: [],
    },
  });
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with path .claude/agents/st-pr-reviewer.md', () => {
    const files = generatePrReviewerAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.claude/agents/st-pr-reviewer.md');
  });

  it('frontmatter has model: opus, tier: quality, read-only tools', () => {
    const files = generatePrReviewerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('model: opus');
    expect(content).toContain('tier: quality');
    expect(content).toContain('tools: Read, Glob, Grep, Bash');
    expect(content).not.toMatch(/tools:.*Write/);
  });

  it('body contains code convention references from walkthrough', () => {
    const files = generatePrReviewerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('camelCase');
    expect(content).toContain('single');
  });

  it('body contains structural strategy enforcement', () => {
    const files = generatePrReviewerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Barrel Exports');
  });

  it('body contains domain authority section', () => {
    const files = generatePrReviewerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Authority & Boundaries');
    expect(content).toContain('Code review standards');
  });

  it('body references cross-file impact analysis', () => {
    const files = generatePrReviewerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/cross-file/i);
  });

  it('skills field includes st-review-pr', () => {
    const files = generatePrReviewerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('st-review-pr');
  });
});
