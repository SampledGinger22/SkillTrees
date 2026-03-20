import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTempRepo, cleanupTempRepo } from '../helpers/fixtures.js';

vi.mock('@clack/prompts', () => ({
  log: {
    info: vi.fn(),
    step: vi.fn(),
    warn: vi.fn(),
  },
}));

import { writeOutputFiles } from '../../src/output/writer.js';
import type { WalkthroughResult } from '../../src/prompts/walkthrough.js';
import type { DiscussionResult } from '../../src/prompts/discussion/types.js';

function createMockDiscussion(): DiscussionResult {
  return {
    workflow: {
      codeReviewProcess: 'PR required',
      deploymentCadence: ['weekly'],
      testingCycle: 'CI tests',
      bugFixProcess: 'branch and fix',
      featureProcess: 'branch and implement',
      incidentProcess: 'hotfix',
    },
    conventions: {
      approvalProcess: '1 reviewer',
      ticketWorkflow: 'Jira',
      namingStandards: 'camelCase',
      additionalConventions: '',
    },
    autonomy: {
      shouldDo: ['Write tests'],
      shouldNotDo: ['Push to main'],
      trustLevel: 'standard',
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
  };
}

const DEFAULT_PERMS = {
  trustLevel: 'standard' as const,
  allow: [] as string[],
  remove: [] as string[],
};

function createMockWalkthroughResult(opts?: { hasPatterns?: boolean }): WalkthroughResult {
  const hasPatterns = opts?.hasPatterns ?? true;

  return {
    stack: {
      language: 'TypeScript',
      framework: 'Next.js',
      runtime: 'Node.js',
      packageManager: 'npm',
      testCommand: 'vitest run',
      lintCommand: 'eslint .',
      buildCommand: 'tsup',
      allDetections: [],
      confidence: { language: 'HIGH' },
    },
    gitConventions: {
      commitFormat: {
        pattern: 'conventional-commits',
        description: 'Conventional Commits',
        examples: [],
        confidence: 'HIGH',
      },
      branchNaming: {
        pattern: 'prefix-based',
        description: 'feature/*, fix/*',
        examples: [],
        confidence: 'MEDIUM',
      },
    },
    codeConventions: {
      naming: { value: 'camelCase', confidence: 'HIGH' },
      indentation: { value: '2-space', confidence: 'HIGH' },
      quotes: { value: 'single', confidence: 'HIGH' },
      importPatterns: { barrelExports: true },
      configFilesUsed: [],
      filesAnalyzed: 25,
    },
    structure: {
      tree: {
        name: '.',
        path: '.',
        annotation: { purpose: 'Project root', confidence: 'HIGH' },
        fileCount: 5,
        primaryExtensions: ['.ts'],
        children: [],
      },
      totalFiles: 15,
      totalDirectories: 3,
    },
    patterns: {
      adoptedPatterns: hasPatterns
        ? [
            {
              name: 'named-exports',
              description: 'Prefers named exports',
              adoptionRate: 85,
              adherentFiles: ['src/a.ts', 'src/b.ts'],
              nonAdherentFiles: ['src/c.ts'],
            },
          ]
        : [],
      ignoredPatterns: hasPatterns ? ['try-catch'] : [],
    },
    customSkills: [],
    proceed: true,
  };
}

describe('writeOutputFiles', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = createTempRepo({});
  });

  afterEach(() => {
    cleanupTempRepo(tempDir);
  });

  it('in normal mode creates state file on disk', async () => {
    const context = createMockWalkthroughResult();
    const result = await writeOutputFiles(
      context,
      createMockDiscussion(),
      DEFAULT_PERMS,
      tempDir,
      false,
    );

    expect(result.dryRun).toBe(false);
    expect(result.filesWritten.length).toBeGreaterThan(0);

    const statePath = join(tempDir, '.claude', 'skilltrees-state.json');
    expect(existsSync(statePath)).toBe(true);

    const state = JSON.parse(readFileSync(statePath, 'utf-8'));
    expect(state.version).toBeDefined();
    expect(state.scanResults).toBeDefined();
  });

  it('in dry-run mode creates NO files but returns what would be created', async () => {
    const context = createMockWalkthroughResult();
    const result = await writeOutputFiles(
      context,
      createMockDiscussion(),
      DEFAULT_PERMS,
      tempDir,
      true,
    );

    expect(result.dryRun).toBe(true);
    expect(result.filesWritten.length).toBe(0);
    expect(result.wouldCreate).toBeDefined();
    expect(result.wouldCreate!.length).toBeGreaterThan(0);

    // No files actually written
    const statePath = join(tempDir, '.claude', 'skilltrees-state.json');
    expect(existsSync(statePath)).toBe(false);
  });

  it('creates cleanup-tasks.md when patterns are adopted', async () => {
    const context = createMockWalkthroughResult({ hasPatterns: true });
    const _result = await writeOutputFiles(
      context,
      createMockDiscussion(),
      DEFAULT_PERMS,
      tempDir,
      false,
    );

    const cleanupPath = join(tempDir, '.claude', 'cleanup-tasks.md');
    expect(existsSync(cleanupPath)).toBe(true);

    const content = readFileSync(cleanupPath, 'utf-8');
    expect(content).toContain('named-exports');
    expect(content).toContain('src/c.ts');
  });

  it('creates cleanup skill when patterns are adopted', async () => {
    const context = createMockWalkthroughResult({ hasPatterns: true });
    await writeOutputFiles(context, createMockDiscussion(), DEFAULT_PERMS, tempDir, false);

    const skillPath = join(tempDir, 'skills', 'st-cleanup', 'SKILL.md');
    expect(existsSync(skillPath)).toBe(true);

    const content = readFileSync(skillPath, 'utf-8');
    expect(content).toContain('cleanup');
  });

  it('does not create cleanup files when no patterns adopted', async () => {
    const context = createMockWalkthroughResult({ hasPatterns: false });
    await writeOutputFiles(context, createMockDiscussion(), DEFAULT_PERMS, tempDir, false);

    const cleanupPath = join(tempDir, '.claude', 'cleanup-tasks.md');
    expect(existsSync(cleanupPath)).toBe(false);
  });
});
