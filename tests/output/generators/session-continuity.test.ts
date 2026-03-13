import { describe, it, expect } from 'vitest';
import { generateSessionContinuitySection } from '../../../src/output/generators/session-continuity.js';

describe('generateSessionContinuitySection', () => {
  it('returns a string', () => {
    const result = generateSessionContinuitySection();
    expect(typeof result).toBe('string');
  });

  it('contains Session Continuity heading', () => {
    const result = generateSessionContinuitySection();
    expect(result).toContain('## Session Continuity');
  });

  it('references skilltrees-state.json', () => {
    const result = generateSessionContinuitySection();
    expect(result).toContain('.claude/skilltrees-state.json');
  });

  it('references .claude/maps/ directory', () => {
    const result = generateSessionContinuitySection();
    expect(result).toContain('.claude/maps/');
  });

  it('instructs Claude to check files on session start', () => {
    const result = generateSessionContinuitySection();
    // Should contain instruction language about checking/reading on start or resume
    expect(result).toMatch(/check|read|load|consult/i);
    expect(result).toMatch(/start|resum|begin/i);
  });

  it('is concise (under 20 lines)', () => {
    const result = generateSessionContinuitySection();
    const lineCount = result.split('\n').length;
    expect(lineCount).toBeLessThanOrEqual(20);
  });
});
