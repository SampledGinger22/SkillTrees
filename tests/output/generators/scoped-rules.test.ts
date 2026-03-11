import { describe, it, expect } from 'vitest';
import { generateScopedRules } from '../../../src/output/generators/scoped-rules.js';
import type { WalkthroughResult } from '../../../src/prompts/walkthrough.js';

function makeWalkthrough(overrides?: Partial<WalkthroughResult>): WalkthroughResult {
  return {
    stack: {
      language: 'TypeScript',
      framework: 'Express',
      runtime: 'Node.js',
      packageManager: 'npm',
      testCommand: 'npm test',
      lintCommand: 'npm run lint',
      buildCommand: 'npm run build',
      devCommand: 'npm run dev',
      allDetections: [],
      confidence: {},
    },
    gitConventions: {
      commitFormat: {
        pattern: 'conventional-commits',
        description: 'Conventional Commits (type(scope): description)',
        examples: ['feat(auth): add login endpoint'],
        confidence: 'HIGH',
      },
      branchNaming: {
        pattern: 'type/description',
        description: 'Type-prefixed branches',
        examples: ['feature/add-auth'],
        confidence: 'HIGH',
      },
    },
    codeConventions: {
      naming: { value: 'camelCase', confidence: 'HIGH' },
      indentation: { value: '2 spaces', confidence: 'HIGH' },
      quotes: { value: 'single', confidence: 'HIGH' },
      importPatterns: { barrelExports: true },
      configFilesUsed: ['.prettierrc'],
      filesAnalyzed: 42,
    },
    structure: {
      tree: {
        name: 'root',
        path: '.',
        annotation: { purpose: 'Application source code', confidence: 'HIGH' },
        fileCount: 100,
        primaryExtensions: ['.ts'],
        children: [
          {
            name: 'src',
            path: 'src',
            annotation: { purpose: 'Application source code', confidence: 'HIGH' },
            fileCount: 80,
            primaryExtensions: ['.ts'],
            children: [
              {
                name: 'api',
                path: 'src/api',
                annotation: { purpose: 'API routes/endpoints', confidence: 'HIGH' },
                fileCount: 15,
                primaryExtensions: ['.ts'],
                children: [],
              },
              {
                name: 'services',
                path: 'src/services',
                annotation: { purpose: 'Business logic services', confidence: 'HIGH' },
                fileCount: 20,
                primaryExtensions: ['.ts'],
                children: [],
              },
              {
                name: 'models',
                path: 'src/models',
                annotation: { purpose: 'Data models', confidence: 'HIGH' },
                fileCount: 10,
                primaryExtensions: ['.ts'],
                children: [],
              },
            ],
          },
          {
            name: 'tests',
            path: 'tests',
            annotation: { purpose: 'Test files', confidence: 'HIGH' },
            fileCount: 20,
            primaryExtensions: ['.ts'],
            children: [],
          },
        ],
      },
      totalFiles: 100,
      totalDirectories: 10,
    },
    patterns: { adopted: [], rejected: [], confirmed: [] },
    customSkills: [],
    proceed: true,
    ...overrides,
  };
}

describe('generateScopedRules', () => {
  it('returns an array of {path, content} tuples', () => {
    const result = generateScopedRules(makeWalkthrough());
    expect(Array.isArray(result)).toBe(true);
    for (const item of result) {
      expect(item).toHaveProperty('path');
      expect(item).toHaveProperty('content');
    }
  });

  it('generates rules for detected directories with known annotations', () => {
    const result = generateScopedRules(makeWalkthrough());
    // Should have rules for api, services, models, tests
    const paths = result.map((r) => r.path);
    expect(paths.some((p) => p.includes('api'))).toBe(true);
    expect(paths.some((p) => p.includes('services'))).toBe(true);
    expect(paths.some((p) => p.includes('tests'))).toBe(true);
  });

  it('each rule file is under 15 lines', () => {
    const result = generateScopedRules(makeWalkthrough());
    for (const item of result) {
      const lineCount = item.content.split('\n').length;
      expect(lineCount).toBeLessThanOrEqual(15);
    }
  });

  it('each rule file has a title and bullet points', () => {
    const result = generateScopedRules(makeWalkthrough());
    for (const item of result) {
      // Should start with # heading
      expect(item.content).toMatch(/^# /);
      // Should have at least one bullet point
      expect(item.content).toContain('- ');
    }
  });

  it('file paths are under .claude/rules/', () => {
    const result = generateScopedRules(makeWalkthrough());
    for (const item of result) {
      expect(item.path).toMatch(/^\.claude\/rules\//);
    }
  });

  it('does not generate generic placeholder rules', () => {
    const result = generateScopedRules(makeWalkthrough());
    for (const item of result) {
      // Should not have placeholder-style content
      expect(item.content).not.toContain('TODO');
      expect(item.content).not.toContain('placeholder');
    }
  });

  it('produces no rules for structure with no annotated directories', () => {
    const empty = makeWalkthrough({
      structure: {
        tree: {
          name: 'root',
          path: '.',
          annotation: { purpose: 'Application source code', confidence: 'HIGH' },
          fileCount: 5,
          primaryExtensions: ['.txt'],
          children: [],
        },
        totalFiles: 5,
        totalDirectories: 1,
      },
    });
    const result = generateScopedRules(empty);
    expect(result.length).toBe(0);
  });
});
