import { describe, it, expect } from 'vitest';
import { generatePrFeedbackHook } from '../../../src/output/generators/hooks-config.js';

describe('generatePrFeedbackHook', () => {
  describe('when enabled', () => {
    it('returns PostToolUse with Bash matcher', () => {
      const result = generatePrFeedbackHook(true);
      expect(result).not.toBeNull();
      expect(result!.PostToolUse).toBeDefined();
      const hooks = result!.PostToolUse as Array<Record<string, unknown>>;
      expect(hooks).toHaveLength(1);
      expect(hooks[0].matcher).toBe('Bash');
    });

    it('hook type is "agent"', () => {
      const result = generatePrFeedbackHook(true);
      const hooks = result!.PostToolUse as Array<Record<string, unknown>>;
      const innerHooks = hooks[0].hooks as Array<Record<string, unknown>>;
      expect(innerHooks).toHaveLength(1);
      expect(innerHooks[0].type).toBe('agent');
    });

    it('timeout is 600 seconds', () => {
      const result = generatePrFeedbackHook(true);
      const hooks = result!.PostToolUse as Array<Record<string, unknown>>;
      const innerHooks = hooks[0].hooks as Array<Record<string, unknown>>;
      expect(innerHooks[0].timeout).toBe(600);
    });

    it('prompt mentions "git push" check', () => {
      const result = generatePrFeedbackHook(true);
      const hooks = result!.PostToolUse as Array<Record<string, unknown>>;
      const innerHooks = hooks[0].hooks as Array<Record<string, unknown>>;
      const prompt = innerHooks[0].prompt as string;
      expect(prompt).toContain('git push');
    });

    it('prompt mentions max 3 rounds', () => {
      const result = generatePrFeedbackHook(true);
      const hooks = result!.PostToolUse as Array<Record<string, unknown>>;
      const innerHooks = hooks[0].hooks as Array<Record<string, unknown>>;
      const prompt = innerHooks[0].prompt as string;
      expect(prompt).toMatch(/max 3|3 round/i);
    });

    it('has a human-readable description', () => {
      const result = generatePrFeedbackHook(true);
      const hooks = result!.PostToolUse as Array<Record<string, unknown>>;
      expect(hooks[0].description).toBeTruthy();
      expect(typeof hooks[0].description).toBe('string');
    });
  });

  describe('when disabled', () => {
    it('returns null', () => {
      const result = generatePrFeedbackHook(false);
      expect(result).toBeNull();
    });
  });
});
