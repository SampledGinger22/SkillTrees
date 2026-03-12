import { describe, it, expect } from 'vitest';
import { generateTpmAgent } from '../../../../src/output/generators/agents/tpm.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateTpmAgent', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with correct path', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.claude/agents/st-tpm.md');
  });

  it('frontmatter has model: haiku and tier: budget', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/^---\n/);
    expect(content).toContain('model: haiku');
    expect(content).toContain('tier: budget');
  });

  it('frontmatter has read-only tools', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Read');
    expect(content).not.toMatch(/tools:.*Write/);
    expect(content).not.toMatch(/tools:.*Edit/);
  });

  it('body uses budgetTierSection with numbered steps (contains "Follow these steps IN ORDER")', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Follow these steps IN ORDER');
    // Should have numbered steps
    expect(content).toMatch(/1\./);
    expect(content).toMatch(/2\./);
    expect(content).toMatch(/3\./);
  });

  it('body references ticket workflow from discussion.conventions.ticketWorkflow', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Jira board');
  });

  it('body contains explicit priority assessment checklist (not open-ended "use judgment")', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Priority Assessment');
    expect(content).toContain('production');
    expect(content).toContain('P1');
    expect(content).toContain('P2');
    expect(content).toContain('P3');
    // Must NOT have "use your judgment"
    expect(content.toLowerCase()).not.toContain('use your judgment');
  });

  it('body contains scope tracking instructions', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Scope Tracking');
  });

  it('has domain authority section', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Authority & Boundaries');
    expect(content).toContain('Your Domain');
  });

  it('contains status reporting section with budgetTierSection', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Status Reporting');
  });

  it('contains cross-agent awareness section', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Cross-Agent Awareness');
  });

  it('references approval process from discussion', () => {
    const files = generateTpmAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('1 approval required');
  });

  it('uses custom ticket workflow from overrides', () => {
    const customDiscussion = makeDiscussion({
      conventions: {
        ...makeDiscussion().conventions,
        ticketWorkflow: 'Linear board with cycles',
      },
    });
    const files = generateTpmAgent(walkthrough, customDiscussion);
    const content = files[0].content;
    expect(content).toContain('Linear board with cycles');
  });
});
