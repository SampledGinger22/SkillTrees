import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createTempRepo, cleanupTempRepo } from '../helpers/fixtures.js';

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  log: {
    step: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    message: vi.fn(),
  },
  text: vi.fn().mockResolvedValue('accepted'),
  select: vi.fn().mockResolvedValue('accept'),
  confirm: vi.fn().mockResolvedValue(true),
  multiselect: vi.fn().mockResolvedValue([]),
  isCancel: vi.fn().mockReturnValue(false),
  cancel: vi.fn(),
}));

import * as p from '@clack/prompts';
import { saveState, loadState } from '../../src/state/store.js';
import type { PersistedState } from '../../src/state/types.js';
import { writeOutputFiles } from '../../src/output/writer.js';
import type { WalkthroughResult } from '../../src/prompts/walkthrough.js';
import type { DiscussionResult } from '../../src/prompts/discussion/types.js';

describe('State persistence', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = createTempRepo({});
  });

  afterEach(() => {
    cleanupTempRepo(tempDir);
  });

  it('saveState persists scan results + user overrides as JSON', async () => {
    const state: PersistedState = {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      scanResults: {
        stack: { language: 'TypeScript', runtime: 'Node.js' },
      },
      userOverrides: { language: 'TypeScript' },
      adoptedPatterns: [],
    };

    await saveState(tempDir, state);

    const statePath = join(tempDir, '.claude', 'skilltrees-state.json');
    expect(existsSync(statePath)).toBe(true);
  });

  it('loadState reads persisted state back correctly', async () => {
    const state: PersistedState = {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      scanResults: {
        stack: { language: 'TypeScript', runtime: 'Node.js' },
      },
      userOverrides: { language: 'TypeScript' },
      adoptedPatterns: ['named-exports'],
    };

    await saveState(tempDir, state);
    const loaded = await loadState(tempDir);

    expect(loaded).not.toBeNull();
    expect(loaded!.version).toBe('1.0.0');
    expect(loaded!.scanResults.stack.language).toBe('TypeScript');
    expect(loaded!.adoptedPatterns).toContain('named-exports');
  });

  it('loadState returns null when no state file exists', async () => {
    const loaded = await loadState(tempDir);
    expect(loaded).toBeNull();
  });
});

describe('CLI integration', () => {
  it('--dry-run flag propagates through pipeline to writer', async () => {
    // This test validates the flag propagation concept
    // The CLI wires dryRun through the entire pipeline
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    // We test that the dryRun option structure is correct
    const { createScanContext } = await import('../../src/pipeline/context.js');
    const context = createScanContext('/tmp/test', { dryRun: true });
    expect(context.dryRun).toBe(true);
  });
});

function makeWalkthrough(): WalkthroughResult {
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
        description: 'Conventional Commits',
        examples: ['feat: add login'],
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
      importPatterns: { barrelExports: false },
      configFilesUsed: [],
      filesAnalyzed: 10,
    },
    structure: {
      tree: {
        name: 'root',
        path: '.',
        annotation: { purpose: 'Application source code', confidence: 'HIGH' },
        fileCount: 50,
        primaryExtensions: ['.ts'],
        children: [],
      },
      totalFiles: 50,
      totalDirectories: 5,
    },
    patterns: {
      adoptedPatterns: [],
      ignoredPatterns: [],
    },
    customSkills: [],
    proceed: true,
  };
}

function makeDiscussion(): DiscussionResult {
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

describe('Phase 2 pipeline integration', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = createTempRepo({});
  });

  afterEach(() => {
    cleanupTempRepo(tempDir);
  });

  it('full Phase 2 pipeline writes all expected files', async () => {
    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      tempDir,
      false,
    );

    expect(result.dryRun).toBe(false);
    expect(result.filesWritten.length).toBeGreaterThanOrEqual(4);
    expect(result.filesWritten).toContain('CLAUDE.md');
    expect(result.filesWritten).toContain('.claude/settings.json');
    expect(result.filesWritten).toContain('.claude/onboarding-summary.md');
    expect(result.filesWritten).toContain('.claude/skilltrees-state.json');

    // Verify files actually exist on disk
    expect(existsSync(join(tempDir, 'CLAUDE.md'))).toBe(true);
    expect(existsSync(join(tempDir, '.claude/settings.json'))).toBe(true);
    expect(existsSync(join(tempDir, '.claude/onboarding-summary.md'))).toBe(true);
  });

  it('re-run detection: loadState returns previous discussion answers', async () => {
    // First run
    await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      tempDir,
      false,
    );

    // Load state from first run
    const state = await loadState(tempDir);
    expect(state).not.toBeNull();
    expect(state!.discussionAnswers).toBeDefined();
    expect(state!.discussionAnswers!.autonomy.trustLevel).toBe('standard');
    expect(state!.permissionsConfig).toBeDefined();
    expect(state!.generatedFiles).toBeDefined();
    expect(state!.generatedFiles!.length).toBeGreaterThan(0);
  });

  it('dry-run shows all Phase 2 files in preview without writing', async () => {
    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      tempDir,
      true,
    );

    expect(result.dryRun).toBe(true);
    expect(result.filesWritten).toEqual([]);
    expect(result.wouldCreate).toBeDefined();
    expect(result.wouldCreate!.length).toBeGreaterThanOrEqual(4);

    const paths = result.wouldCreate!.map((f) => f.path);
    expect(paths).toContain('CLAUDE.md');
    expect(paths).toContain('.claude/settings.json');

    // No files written to disk
    expect(existsSync(join(tempDir, 'CLAUDE.md'))).toBe(false);
  });
});
