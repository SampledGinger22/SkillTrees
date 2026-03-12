import { describe, it, expect } from 'vitest';
import { generateQaAgent } from '../../../../src/output/generators/agents/qa.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateQaAgent', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with correct path', () => {
    const files = generateQaAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.claude/agents/st-qa.md');
  });

  it('frontmatter has model: sonnet and tier: balanced', () => {
    const files = generateQaAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/^---\n/);
    expect(content).toContain('model: sonnet');
    expect(content).toContain('tier: balanced');
  });

  it('frontmatter has read-only tools (QA validates, does not implement)', () => {
    const files = generateQaAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Read');
    expect(content).toContain('Grep');
    // Should NOT have Write or Edit
    expect(content).not.toMatch(/tools:.*Write/);
    expect(content).not.toMatch(/tools:.*Edit/);
  });

  it('body references acceptance criteria patterns from discussion.workflow', () => {
    const files = generateQaAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Acceptance Criteria');
    // Should reference the code review process from discussion
    expect(content).toMatch(/PR review|code review/i);
  });

  it('body contains edge case validation and regression checking', () => {
    const files = generateQaAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Validation Approach');
    expect(content).toMatch(/edge case/i);
    expect(content).toMatch(/regression/i);
  });

  it('has domain authority section', () => {
    const files = generateQaAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Authority & Boundaries');
    expect(content).toContain('Your Domain');
  });

  it('contains quality gates section', () => {
    const files = generateQaAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Quality Gates');
  });

  it('contains cross-agent awareness section', () => {
    const files = generateQaAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Cross-Agent Awareness');
  });

  it('references workflow processes from discussion', () => {
    const customDiscussion = makeDiscussion({
      workflow: {
        ...makeDiscussion().workflow,
        codeReviewProcess: 'Two approvals needed before merge',
      },
    });
    const files = generateQaAgent(walkthrough, customDiscussion);
    const content = files[0].content;
    expect(content).toContain('Two approvals needed before merge');
  });
});
