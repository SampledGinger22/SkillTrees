import { describe, it, expect } from 'vitest';
import { makeDiscussion } from './fixtures.js';
import { generateReviewSettings } from '../../../../src/output/generators/agents/review-settings.js';

describe('generateReviewSettings', () => {
  it('returns GeneratedFile with path .claude/review-settings.json', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);

    expect(result.path).toBe('.claude/review-settings.json');
  });

  it('produces valid JSON content', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);

    expect(() => JSON.parse(result.content)).not.toThrow();
  });

  it('contains convergenceSeverity defaulting to "high"', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);
    const parsed = JSON.parse(result.content);

    expect(parsed.convergenceSeverity).toBe('high');
  });

  it('contains maxInternalRounds defaulting to 3', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);
    const parsed = JSON.parse(result.content);

    expect(parsed.maxInternalRounds).toBe(3);
  });

  it('contains maxExternalRounds defaulting to 3', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);
    const parsed = JSON.parse(result.content);

    expect(parsed.maxExternalRounds).toBe(3);
  });

  it('contains autoRouteFindings defaulting to true', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);
    const parsed = JSON.parse(result.content);

    expect(parsed.autoRouteFindings).toBe(true);
  });

  it('contains 4 findingCategories', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);
    const parsed = JSON.parse(result.content);

    expect(parsed.findingCategories).toEqual([
      'spec-flaw',
      'test-gap',
      'implementation-bug',
      'convention-violation',
    ]);
  });

  it('content is pretty-printed with 2-space indent', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);

    // Verify indentation: second line should start with 2 spaces
    const lines = result.content.split('\n');
    expect(lines[1]).toMatch(/^ {2}"/);
  });

  it('has a descriptive description field', () => {
    const discussion = makeDiscussion();
    const result = generateReviewSettings(discussion);

    expect(result.description).toBeTruthy();
    expect(result.description.length).toBeGreaterThan(10);
  });
});
