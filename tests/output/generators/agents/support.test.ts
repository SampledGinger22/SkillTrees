import { describe, it, expect } from 'vitest';
import { generateSupportAgent } from '../../../../src/output/generators/agents/support.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateSupportAgent', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with correct path', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.claude/agents/st-support.md');
  });

  it('frontmatter has model: haiku and tier: budget', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/^---\n/);
    expect(content).toContain('model: haiku');
    expect(content).toContain('tier: budget');
  });

  it('frontmatter has read-only tools', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Read');
    expect(content).not.toMatch(/tools:.*Write/);
    expect(content).not.toMatch(/tools:.*Edit/);
  });

  it('body uses budgetTierSection with numbered steps', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Follow these steps IN ORDER');
    expect(content).toMatch(/1\./);
    expect(content).toMatch(/2\./);
  });

  it('body references incident process from discussion.workflow.incidentProcess', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Hotfix branch, deploy, postmortem');
  });

  it('body contains explicit triage checklist with concrete examples', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Issue Triage');
    expect(content).toMatch(/bug report/i);
    expect(content).toMatch(/feature request/i);
    // Must NOT have "use your judgment"
    expect(content.toLowerCase()).not.toContain('use your judgment');
  });

  it('has domain authority section', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Authority & Boundaries');
    expect(content).toContain('Your Domain');
  });

  it('contains reproduction steps section with budgetTierSection', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Reproduction Steps');
  });

  it('contains user communication section', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## User Communication');
  });

  it('contains cross-agent awareness section', () => {
    const files = generateSupportAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Cross-Agent Awareness');
  });

  it('uses custom incident process from overrides', () => {
    const customDiscussion = makeDiscussion({
      workflow: {
        ...makeDiscussion().workflow,
        incidentProcess: 'PagerDuty alert -> incident channel -> hotfix',
      },
    });
    const files = generateSupportAgent(walkthrough, customDiscussion);
    const content = files[0].content;
    expect(content).toContain('PagerDuty alert -> incident channel -> hotfix');
  });
});
