import { describe, it, expect } from 'vitest';
import { buildPermissions, UNIVERSAL_DENY_LIST } from '../../src/shared/permissions.js';
import type { StackResult } from '../../src/scanners/stack/detector.js';
import type { WalkthroughResult } from '../../src/prompts/walkthrough.js';

function makeStack(overrides: Partial<StackResult> = {}): StackResult {
  return {
    language: 'TypeScript',
    runtime: 'node',
    testCommand: 'npm run test',
    buildCommand: 'npm run build',
    lintCommand: 'npm run lint',
    allDetections: [],
    confidence: {},
    ...overrides,
  };
}

function makeWalkthrough(stackOverrides: Partial<StackResult> = {}): WalkthroughResult {
  return {
    stack: makeStack(stackOverrides),
    gitConventions: {} as unknown as WalkthroughResult['gitConventions'],
    codeConventions: {} as unknown as WalkthroughResult['codeConventions'],
    structure: {} as unknown as WalkthroughResult['structure'],
    patterns: {} as unknown as WalkthroughResult['patterns'],
    customSkills: [],
    proceed: true,
  };
}

describe('permissions', () => {
  describe('UNIVERSAL_DENY_LIST', () => {
    it('includes destructive bash operations', () => {
      expect(UNIVERSAL_DENY_LIST).toContain('Bash(rm -rf *)');
      expect(UNIVERSAL_DENY_LIST).toContain('Bash(git push --force *)');
      expect(UNIVERSAL_DENY_LIST).toContain('Bash(git push * --force)');
      expect(UNIVERSAL_DENY_LIST).toContain('Bash(git reset --hard *)');
      expect(UNIVERSAL_DENY_LIST).toContain('Bash(git clean -f *)');
    });

    it('includes destructive SQL operations', () => {
      expect(UNIVERSAL_DENY_LIST).toContain('Bash(DROP TABLE *)');
      expect(UNIVERSAL_DENY_LIST).toContain('Bash(DROP DATABASE *)');
      expect(UNIVERSAL_DENY_LIST).toContain('Bash(truncate *)');
    });
  });

  describe('buildPermissions', () => {
    describe('output format', () => {
      it('returns allow and deny arrays of strings', () => {
        const result = buildPermissions(makeWalkthrough(), 'strict', { allow: [], remove: [] });
        expect(result).toHaveProperty('allow');
        expect(result).toHaveProperty('deny');
        expect(Array.isArray(result.allow)).toBe(true);
        expect(Array.isArray(result.deny)).toBe(true);
      });

      it('all allow entries use Tool(specifier) syntax', () => {
        const result = buildPermissions(makeWalkthrough(), 'standard', { allow: [], remove: [] });
        for (const entry of result.allow) {
          expect(entry).toMatch(/^(Bash|Read|Edit)\(.+\)$/);
        }
      });

      it('all deny entries use Tool(specifier) syntax', () => {
        const result = buildPermissions(makeWalkthrough(), 'strict', { allow: [], remove: [] });
        for (const entry of result.deny) {
          expect(entry).toMatch(/^(Bash|Read|Edit)\(.+\)$/);
        }
      });
    });

    describe('strict trust level', () => {
      it('only allows detected commands', () => {
        const result = buildPermissions(
          makeWalkthrough({
            testCommand: 'npm run test',
            buildCommand: undefined,
            lintCommand: undefined,
          }),
          'strict',
          { allow: [], remove: [] },
        );
        expect(result.allow).toContain('Bash(npm run test)');
        expect(result.allow).toContain('Bash(npm run test *)');
        // Should NOT have git read ops
        expect(result.allow).not.toContain('Bash(git status)');
        expect(result.allow).not.toContain('Bash(git log *)');
      });

      it('includes no allow entries when no commands detected', () => {
        const result = buildPermissions(
          makeWalkthrough({
            testCommand: undefined,
            buildCommand: undefined,
            lintCommand: undefined,
          }),
          'strict',
          { allow: [], remove: [] },
        );
        expect(result.allow).toHaveLength(0);
      });
    });

    describe('standard trust level', () => {
      it('includes detected commands', () => {
        const result = buildPermissions(makeWalkthrough(), 'standard', { allow: [], remove: [] });
        expect(result.allow).toContain('Bash(npm run test)');
        expect(result.allow).toContain('Bash(npm run test *)');
        expect(result.allow).toContain('Bash(npm run build)');
        expect(result.allow).toContain('Bash(npm run lint)');
      });

      it('adds git read operations', () => {
        const result = buildPermissions(makeWalkthrough(), 'standard', { allow: [], remove: [] });
        expect(result.allow).toContain('Bash(git status)');
        expect(result.allow).toContain('Bash(git log *)');
        expect(result.allow).toContain('Bash(git diff *)');
        expect(result.allow).toContain('Bash(git branch *)');
      });
    });

    describe('permissive trust level', () => {
      it('adds broad wildcards', () => {
        const result = buildPermissions(makeWalkthrough(), 'permissive', { allow: [], remove: [] });
        expect(result.allow).toContain('Bash(git *)');
        expect(result.allow).toContain('Bash(npm *)');
      });

      it('still includes universal deny list', () => {
        const result = buildPermissions(makeWalkthrough(), 'permissive', { allow: [], remove: [] });
        for (const denied of UNIVERSAL_DENY_LIST) {
          expect(result.deny).toContain(denied);
        }
      });
    });

    describe('sensitive file deny rules', () => {
      it('adds Read() and Edit() deny rules for sensitive patterns', () => {
        const result = buildPermissions(makeWalkthrough(), 'strict', { allow: [], remove: [] });
        expect(result.deny).toContain('Read(.env*)');
        expect(result.deny).toContain('Edit(.env*)');
        expect(result.deny).toContain('Read(*.pem)');
        expect(result.deny).toContain('Edit(*.pem)');
        expect(result.deny).toContain('Read(*.key)');
        expect(result.deny).toContain('Edit(*.key)');
      });

      it('adds read-only deny rules for protected files', () => {
        const result = buildPermissions(makeWalkthrough(), 'strict', { allow: [], remove: [] });
        expect(result.deny).toContain('Edit(*.lock)');
        expect(result.deny).toContain('Edit(docker-compose.yml)');
        expect(result.deny).toContain('Edit(Makefile)');
        expect(result.deny).toContain('Edit(.github/**)');
      });
    });

    describe('user additions', () => {
      it('appends custom allow entries', () => {
        const result = buildPermissions(makeWalkthrough(), 'strict', {
          allow: ['Bash(custom-command)'],
          remove: [],
        });
        expect(result.allow).toContain('Bash(custom-command)');
      });

      it('removes matching entries from deny list', () => {
        const result = buildPermissions(makeWalkthrough(), 'strict', {
          allow: [],
          remove: ['Read(.env*)'],
        });
        expect(result.deny).not.toContain('Read(.env*)');
      });

      it('does not remove non-matching entries', () => {
        const result = buildPermissions(makeWalkthrough(), 'strict', {
          allow: [],
          remove: ['Read(.env*)'],
        });
        // Other deny rules should still be present
        expect(result.deny).toContain('Bash(rm -rf *)');
      });
    });
  });
});
