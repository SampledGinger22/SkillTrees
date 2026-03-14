import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';
import { generatePrFeedbackAgent } from '../../../../src/output/generators/agents/pr-feedback.js';

describe('generatePrFeedbackAgent', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with path .agents/pr-feedback/AGENT.md', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.agents/pr-feedback/AGENT.md');
  });

  it('contains "PR Feedback Monitor" and NOT "CodeRabbit"', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('PR Feedback Monitor');
    expect(content).not.toContain('CodeRabbit');
  });

  it('mentions handling multiple reviewer types (human, Codacy, SonarQube)', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('human');
    expect(content).toContain('Codacy');
    expect(content).toContain('SonarQube');
  });

  it('includes 3-round limit in fix cycle', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/3.*(round|attempt)/i);
  });

  it('includes circuit breaker (comment on PR on failure)', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('comment');
    expect(content).toMatch(/unresolved/i);
  });

  it('includes wait-for-completion logic before acting', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/wait.*review|poll.*review|review.*complet/i);
  });

  it('includes FULL_TOOLS (Write, Edit needed for fixes)', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Write');
    expect(content).toContain('Edit');
  });

  it('includes manual trigger section for single-round cleanup', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toMatch(/manual.*trigger|single.*round.*cleanup/i);
  });

  it('includes project-specific references (test command, lint command)', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('npm test');
    expect(content).toContain('npm run lint');
  });

  it('includes frontmatter with balanced tier', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('model: sonnet');
    expect(content).toContain('tier: balanced');
  });

  it('includes commit message format instruction', () => {
    const files = generatePrFeedbackAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('fix(pr-feedback)');
  });

  it('conditionally adds compliance note when compliance frameworks present', () => {
    const complianceDiscussion = makeDiscussion({
      compliance: {
        frameworks: ['SOC2', 'HIPAA'],
        consequences: ['Audit findings'],
        customRequirements: '',
      },
    });
    const files = generatePrFeedbackAgent(walkthrough, complianceDiscussion);
    const content = files[0].content;
    expect(content).toMatch(/compliance|human review/i);
  });
});
