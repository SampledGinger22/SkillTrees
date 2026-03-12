import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';
import { generateSecurityAgent } from '../../../../src/output/generators/agents/security.js';

describe('generateSecurityAgent', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with path .claude/agents/st-security.md', () => {
    const files = generateSecurityAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.claude/agents/st-security.md');
  });

  it('frontmatter has model: opus, tier: quality', () => {
    const files = generateSecurityAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('model: opus');
    expect(content).toContain('tier: quality');
  });

  it('frontmatter tools are read-only (no Write/Edit)', () => {
    const files = generateSecurityAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('tools: Read, Glob, Grep, Bash');
    expect(content).not.toContain('Write');
    expect(content).not.toContain('Edit');
  });

  it('body contains OWASP reference and dependency audit instructions', () => {
    const files = generateSecurityAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('OWASP');
    expect(content).toMatch(/[Dd]ependency/);
  });

  it('body includes compliance framework references when discussion.compliance.frameworks is non-empty', () => {
    const d = makeDiscussion({
      compliance: {
        frameworks: ['SOC2', 'HIPAA'],
        consequences: [],
        customRequirements: '',
      },
    });
    const files = generateSecurityAgent(walkthrough, d);
    const content = files[0].content;
    expect(content).toContain('## Compliance');
    expect(content).toContain('SOC2');
    expect(content).toContain('HIPAA');
  });

  it('body omits compliance section when no frameworks specified', () => {
    const files = generateSecurityAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).not.toContain('## Compliance');
  });

  it('body contains domain authority section with security domain', () => {
    const files = generateSecurityAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Authority & Boundaries');
    expect(content).toContain('Security decisions');
    expect(content).toContain('vulnerability assessment');
  });
});
