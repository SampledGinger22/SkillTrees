import { describe, it, expect } from 'vitest';
import {
  getSensitivePatterns,
  UNIVERSAL_SENSITIVE,
  STACK_SENSITIVE,
} from '../../src/shared/sensitive-files.js';
import type { StackResult } from '../../src/scanners/stack/detector.js';

function makeStack(overrides: Partial<StackResult> = {}): StackResult {
  return {
    language: 'TypeScript',
    runtime: 'node',
    allDetections: [],
    confidence: {},
    ...overrides,
  };
}

describe('sensitive-files', () => {
  describe('UNIVERSAL_SENSITIVE', () => {
    it('includes base sensitive patterns', () => {
      expect(UNIVERSAL_SENSITIVE).toContain('.env*');
      expect(UNIVERSAL_SENSITIVE).toContain('*.pem');
      expect(UNIVERSAL_SENSITIVE).toContain('*.key');
      expect(UNIVERSAL_SENSITIVE).toContain('*.cert');
      expect(UNIVERSAL_SENSITIVE).toContain('secrets/');
      expect(UNIVERSAL_SENSITIVE).toContain('credentials/');
    });
  });

  describe('STACK_SENSITIVE', () => {
    it('has Python-specific patterns', () => {
      expect(STACK_SENSITIVE['python']).toContain('.pypirc');
    });

    it('has Node-specific patterns', () => {
      expect(STACK_SENSITIVE['node']).toContain('.npmrc');
    });

    it('has Docker-specific patterns', () => {
      expect(STACK_SENSITIVE['docker']).toContain('*.dockerconfigjson');
    });

    it('has Ruby-specific patterns', () => {
      expect(STACK_SENSITIVE['ruby']).toContain('.gem/credentials');
    });
  });

  describe('getSensitivePatterns', () => {
    it('returns universal patterns for any stack', () => {
      const patterns = getSensitivePatterns(makeStack());
      for (const p of UNIVERSAL_SENSITIVE) {
        expect(patterns).toContain(p);
      }
    });

    it('adds Node-specific patterns for TypeScript/Node runtime', () => {
      const patterns = getSensitivePatterns(makeStack({ language: 'TypeScript', runtime: 'node' }));
      expect(patterns).toContain('.npmrc');
    });

    it('adds Python-specific patterns for Python language', () => {
      const patterns = getSensitivePatterns(makeStack({ language: 'Python', runtime: 'python' }));
      expect(patterns).toContain('.pypirc');
    });

    it('adds Docker-specific patterns when framework includes Docker', () => {
      const patterns = getSensitivePatterns(makeStack({ framework: 'Docker' }));
      expect(patterns).toContain('*.dockerconfigjson');
    });

    it('adds Ruby-specific patterns for Ruby language', () => {
      const patterns = getSensitivePatterns(makeStack({ language: 'Ruby', runtime: 'ruby' }));
      expect(patterns).toContain('.gem/credentials');
    });

    it('does not duplicate patterns', () => {
      const patterns = getSensitivePatterns(makeStack());
      const unique = [...new Set(patterns)];
      expect(patterns.length).toBe(unique.length);
    });
  });
});
