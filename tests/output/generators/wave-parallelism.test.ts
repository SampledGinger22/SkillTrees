import { describe, it, expect } from 'vitest';
import { generateWaveParallelismDocs } from '../../../src/output/generators/wave-parallelism.js';
import type { WalkthroughResult } from '../../../src/prompts/walkthrough.js';
import type { DiscussionResult } from '../../../src/prompts/discussion/types.js';

// Minimal walkthrough stub
const mockWalkthrough = {
  proceed: true,
  stack: {
    runtime: 'node',
    language: 'typescript',
    framework: 'express',
    packageManager: 'npm',
    buildTool: '',
    testFramework: 'vitest',
    linter: 'eslint',
    formatter: 'prettier',
    allDetections: [],
  },
  gitConventions: {
    commitFormat: 'conventional',
    branchNaming: 'feature/*',
    prWorkflow: 'squash-merge',
    remoteUrl: 'https://github.com/user/repo',
  },
  codeConventions: {
    indentation: '2 spaces',
    quoteStyle: 'single',
    semicolons: true,
    trailingComma: 'all',
    maxLineLength: 100,
  },
  structure: {
    totalFiles: 50,
    totalDirectories: 10,
    topLevelLayout: [],
    annotatedTree: 'mock-tree',
  },
  patterns: {
    adoptedPatterns: [],
    partialPatterns: [],
  },
} as unknown as WalkthroughResult;

const mockDiscussion = {
  workflow: {
    codeReviewProcess: 'required',
    deploymentCadence: ['weekly'],
    testingCycle: 'per-pr',
    bugFixProcess: 'branch-fix-merge',
    featureProcess: 'branch-develop-merge',
    incidentProcess: 'hotfix',
  },
  conventions: {
    approvalProcess: '1 reviewer',
    ticketWorkflow: 'jira',
    namingStandards: 'kebab-case',
    additionalConventions: '',
  },
  autonomy: {
    shouldDo: ['fix-bugs'],
    shouldNotDo: ['deploy'],
    trustLevel: 'standard' as const,
    customBoundaries: '',
  },
  tribal: {
    undocumentedPatterns: '',
    gotchas: '',
    historicalContext: '',
  },
  compliance: {
    frameworks: [],
    consequences: [],
    customRequirements: '',
  },
} as unknown as DiscussionResult;

describe('generateWaveParallelismDocs', () => {
  it('returns a GeneratedFile array', () => {
    const result = generateWaveParallelismDocs(mockWalkthrough, mockDiscussion);
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it('generates file at .claude/docs/parallelism/dependency-graph.md', () => {
    const result = generateWaveParallelismDocs(mockWalkthrough, mockDiscussion);
    const file = result.find((f) => f.path === '.claude/docs/parallelism/dependency-graph.md');
    expect(file).toBeDefined();
  });

  it('content includes task independence rules', () => {
    const result = generateWaveParallelismDocs(mockWalkthrough, mockDiscussion);
    const file = result[0];
    expect(file.content).toContain('independence');
    expect(file.content).toMatch(/parallel/i);
    expect(file.content).toMatch(/sequential/i);
  });

  it('content includes agent parallelism guidance', () => {
    const result = generateWaveParallelismDocs(mockWalkthrough, mockDiscussion);
    const file = result[0];
    // Should mention which agents can work simultaneously
    expect(file.content).toMatch(/tester/i);
    expect(file.content).toMatch(/security/i);
    expect(file.content).toMatch(/pr.?review/i);
  });

  it('content mentions native agent spawning (not custom runner)', () => {
    const result = generateWaveParallelismDocs(mockWalkthrough, mockDiscussion);
    const file = result[0];
    expect(file.content).toContain('native agent spawning');
    // Must NOT suggest building a custom task runner
    expect(file.content).not.toMatch(/custom task runner/i);
  });

  it('content includes rollup summary format', () => {
    const result = generateWaveParallelismDocs(mockWalkthrough, mockDiscussion);
    const file = result[0];
    expect(file.content).toMatch(/rollup/i);
    expect(file.content).toMatch(/summary/i);
  });

  it('content includes dependency graph format', () => {
    const result = generateWaveParallelismDocs(mockWalkthrough, mockDiscussion);
    const file = result[0];
    expect(file.content).toMatch(/depend/i);
    expect(file.content).toMatch(/graph/i);
  });
});
