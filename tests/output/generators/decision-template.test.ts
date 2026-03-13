import { describe, it, expect } from 'vitest';
import { generateDecisionTemplate } from '../../../src/output/generators/decision-template.js';

describe('generateDecisionTemplate', () => {
  it('returns a GeneratedFile with correct path', () => {
    const result = generateDecisionTemplate();
    expect(result.path).toBe('.claude/decisions/TEMPLATE.md');
  });

  it('returns a GeneratedFile with description', () => {
    const result = generateDecisionTemplate();
    expect(result.description).toBe('ADR decision template');
  });

  it('has YAML frontmatter with required fields', () => {
    const result = generateDecisionTemplate();
    expect(result.content).toMatch(/^---\n/);
    expect(result.content).toContain('id: ADR-{NNN}');
    expect(result.content).toContain('title:');
    expect(result.content).toContain('status: proposed');
    expect(result.content).toContain('date:');
    expect(result.content).toContain('decided-by: engineer');
    expect(result.content).toContain('domain:');
  });

  it('has body sections for Context, Decision, Alternatives, Impact', () => {
    const result = generateDecisionTemplate();
    expect(result.content).toContain('## Context');
    expect(result.content).toContain('## Decision');
    expect(result.content).toContain('## Alternatives');
    expect(result.content).toContain('## Impact');
  });

  it('uses line-builder pattern (content is a string)', () => {
    const result = generateDecisionTemplate();
    expect(typeof result.content).toBe('string');
    expect(result.content.length).toBeGreaterThan(0);
  });
});
