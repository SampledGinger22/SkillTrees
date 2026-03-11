import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from '../generators/skills/fixtures.js';
import {
  truncateTier,
  buildBpFrontmatter,
  buildBestPracticesFile,
  type BestPracticesTier,
} from '../../../src/output/generators/best-practices/shared.js';
import { generateBestPractices } from '../../../src/output/generators/best-practices/index.js';

// ---------- shared.ts ----------

describe('truncateTier', () => {
  it('returns lines unchanged when under limit', () => {
    const lines = ['line 1', 'line 2', 'line 3'];
    expect(truncateTier(lines, 5)).toEqual(lines);
  });

  it('truncates lines exceeding limit and appends indicator', () => {
    const lines = Array.from({ length: 25 }, (_, i) => `line ${i + 1}`);
    const result = truncateTier(lines, 20);
    expect(result).toHaveLength(20);
    expect(result[result.length - 1]).toBe('...');
  });

  it('returns empty array for empty input', () => {
    expect(truncateTier([], 10)).toEqual([]);
  });
});

describe('buildBpFrontmatter', () => {
  it('includes generated-by: skilltrees', () => {
    expect(buildBpFrontmatter('typescript')).toContain('generated-by: skilltrees');
  });

  it('includes technology field', () => {
    expect(buildBpFrontmatter('react')).toContain('technology: react');
  });

  it('starts and ends with ---', () => {
    const fm = buildBpFrontmatter('node');
    expect(fm).toMatch(/^---\n/);
    expect(fm).toMatch(/\n---$/);
  });

  it('includes generated-at date', () => {
    const fm = buildBpFrontmatter('python');
    expect(fm).toMatch(/generated-at: \d{4}-\d{2}-\d{2}/);
  });
});

describe('buildBestPracticesFile', () => {
  const tier: BestPracticesTier = {
    coreRules: ['Use strict mode', 'Prefer const over let'],
    thisProject: ['Uses camelCase naming'],
    extendedGuidance: ['Consider using generics for reusable code'],
  };

  it('produces markdown with 3 tiered sections', () => {
    const result = buildBestPracticesFile('typescript', tier);
    expect(result).toContain('## Core Rules');
    expect(result).toContain('## This Project');
    expect(result).toContain('## Extended Guidance');
  });

  it('includes frontmatter', () => {
    const result = buildBestPracticesFile('typescript', tier);
    expect(result).toMatch(/^---\n/);
    expect(result).toContain('generated-by: skilltrees');
  });

  it('includes title with technology name', () => {
    const result = buildBestPracticesFile('typescript', tier);
    expect(result).toContain('# typescript Best Practices');
  });

  it('enforces Core Rules max 20 lines', () => {
    const bigTier: BestPracticesTier = {
      coreRules: Array.from({ length: 30 }, (_, i) => `Rule ${i + 1}`),
      thisProject: ['one'],
      extendedGuidance: ['one'],
    };
    const result = buildBestPracticesFile('typescript', bigTier);
    // Count lines in Core Rules section (between ## Core Rules and ## This Project)
    const coreSection = result.split('## Core Rules')[1].split('## This Project')[0];
    const nonEmptyLines = coreSection.split('\n').filter((l) => l.trim().length > 0);
    expect(nonEmptyLines.length).toBeLessThanOrEqual(20);
  });

  it('enforces This Project max 15 lines', () => {
    const bigTier: BestPracticesTier = {
      coreRules: ['one'],
      thisProject: Array.from({ length: 20 }, (_, i) => `Project rule ${i + 1}`),
      extendedGuidance: ['one'],
    };
    const result = buildBestPracticesFile('react', bigTier);
    const section = result.split('## This Project')[1].split('## Extended Guidance')[0];
    const nonEmptyLines = section.split('\n').filter((l) => l.trim().length > 0);
    expect(nonEmptyLines.length).toBeLessThanOrEqual(15);
  });

  it('enforces Extended Guidance max 80 lines', () => {
    const bigTier: BestPracticesTier = {
      coreRules: ['one'],
      thisProject: ['one'],
      extendedGuidance: Array.from({ length: 100 }, (_, i) => `Guidance ${i + 1}`),
    };
    const result = buildBestPracticesFile('node', bigTier);
    const section = result.split('## Extended Guidance')[1];
    const nonEmptyLines = section.split('\n').filter((l) => l.trim().length > 0);
    expect(nonEmptyLines.length).toBeLessThanOrEqual(80);
  });
});

// ---------- index.ts ----------

describe('generateBestPractices', () => {
  it('TypeScript walkthrough gets typescript.md + index.md', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        framework: 'Express',
        runtime: 'Node.js',
        testCommand: 'npm test',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateBestPractices(wt, makeDiscussion());
    const paths = files.map((f) => f.path);
    expect(paths).toContain('.claude/docs/best-practices/typescript.md');
    expect(paths).toContain('.claude/docs/best-practices/node.md');
    expect(paths).toContain('.claude/docs/best-practices/index.md');
  });

  it('React + TypeScript walkthrough gets both react.md + typescript.md + index.md', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        framework: 'React',
        runtime: 'Node.js',
        testCommand: 'npm test',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateBestPractices(wt, makeDiscussion());
    const paths = files.map((f) => f.path);
    expect(paths).toContain('.claude/docs/best-practices/react.md');
    expect(paths).toContain('.claude/docs/best-practices/typescript.md');
    expect(paths).toContain('.claude/docs/best-practices/node.md');
    expect(paths).toContain('.claude/docs/best-practices/index.md');
  });

  it('Python walkthrough gets python.md + index.md', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'Python',
        framework: 'Flask',
        runtime: 'CPython',
        testCommand: 'pytest',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateBestPractices(wt, makeDiscussion());
    const paths = files.map((f) => f.path);
    expect(paths).toContain('.claude/docs/best-practices/python.md');
    expect(paths).toContain('.claude/docs/best-practices/index.md');
    // Should NOT have typescript or react
    expect(paths).not.toContain('.claude/docs/best-practices/typescript.md');
    expect(paths).not.toContain('.claude/docs/best-practices/react.md');
  });

  it('unknown stack gets generic.md + index.md', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'Rust',
        framework: '',
        runtime: '',
        testCommand: 'cargo test',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateBestPractices(wt, makeDiscussion());
    const paths = files.map((f) => f.path);
    expect(paths).toContain('.claude/docs/best-practices/generic.md');
    expect(paths).toContain('.claude/docs/best-practices/index.md');
  });

  it('This Project sections contain walkthrough-derived content', () => {
    const wt = makeWalkthrough({
      codeConventions: {
        naming: { value: 'camelCase', confidence: 'HIGH' },
        indentation: { value: '2 spaces', confidence: 'HIGH' },
        quotes: { value: 'single', confidence: 'HIGH' },
        importPatterns: { barrelExports: true },
        configFilesUsed: ['.prettierrc'],
        filesAnalyzed: 42,
      },
    });
    const files = generateBestPractices(wt, makeDiscussion());
    const tsFile = files.find((f) => f.path.endsWith('typescript.md'));
    expect(tsFile).toBeDefined();
    // "This Project" should reference project-specific data
    expect(tsFile!.content).toContain('camelCase');
  });

  it('all generated files have frontmatter', () => {
    const files = generateBestPractices(makeWalkthrough(), makeDiscussion());
    for (const file of files) {
      expect(file.content).toMatch(/^---\n/);
    }
  });

  it('index.md links to generated tech files', () => {
    const files = generateBestPractices(makeWalkthrough(), makeDiscussion());
    const indexFile = files.find((f) => f.path.endsWith('index.md'));
    expect(indexFile).toBeDefined();
    expect(indexFile!.content).toContain('typescript.md');
  });

  it('Extended Guidance includes SOLID when user opted in via discussion', () => {
    const disc = makeDiscussion({
      conventions: {
        approvalProcess: '1 approval required',
        ticketWorkflow: 'Jira board',
        namingStandards: 'camelCase',
        additionalConventions: 'We follow SOLID principles',
      },
    });
    const files = generateBestPractices(makeWalkthrough(), disc);
    const tsFile = files.find((f) => f.path.endsWith('typescript.md'));
    expect(tsFile).toBeDefined();
    expect(tsFile!.content).toContain('SOLID');
  });
});
