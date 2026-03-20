import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  log: {
    step: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    message: vi.fn(),
  },
  text: vi.fn(),
  select: vi.fn(),
  multiselect: vi.fn(),
  confirm: vi.fn(),
  isCancel: vi.fn().mockReturnValue(false),
  cancel: vi.fn(),
}));

import * as p from '@clack/prompts';
import { askWorkflow } from '../../../../src/prompts/discussion/categories/workflow.js';
import type { WalkthroughResult } from '../../../../src/prompts/walkthrough.js';

function createMockWalkthrough(projectType = 'api'): WalkthroughResult {
  return {
    stack: {
      language: 'TypeScript',
      framework: 'Express',
      runtime: 'Node.js',
      packageManager: 'npm',
      projectType: projectType as WalkthroughResult['stack']['projectType'],
      allDetections: [],
      confidence: {},
    },
    gitConventions: {
      commitFormat: { pattern: 'conventional', description: '', examples: [], confidence: 'HIGH' },
      branchNaming: { pattern: 'prefix', description: '', examples: [], confidence: 'HIGH' },
    },
    codeConventions: {
      naming: { value: 'camelCase', confidence: 'HIGH' },
      indentation: { value: '2-space', confidence: 'HIGH' },
      quotes: { value: 'single', confidence: 'HIGH' },
      importPatterns: { barrelExports: false },
      configFilesUsed: [],
      filesAnalyzed: 10,
    },
    structure: {
      tree: {
        name: '.',
        path: '.',
        annotation: { purpose: 'root', confidence: 'HIGH' },
        fileCount: 5,
        primaryExtensions: ['.ts'],
        children: [],
      },
      totalFiles: 5,
      totalDirectories: 1,
    },
    patterns: { adopted: [], rejected: [], cleanupTasks: [] },
    customSkills: [],
    proceed: true,
  } as unknown as WalkthroughResult;
}

describe('askWorkflow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  it('returns WorkflowAnswers with correct shape', async () => {
    vi.mocked(p.select).mockResolvedValue('pr-required');
    vi.mocked(p.multiselect).mockResolvedValue(['continuous', 'manual']);
    vi.mocked(p.text)
      .mockResolvedValueOnce('on-commit') // testingCycle (select)
      .mockResolvedValueOnce('triage, fix, test, deploy')
      .mockResolvedValueOnce('spec, branch, implement, PR')
      .mockResolvedValueOnce('page, assess, fix, postmortem');

    const result = await askWorkflow(createMockWalkthrough());

    expect(result).toHaveProperty('codeReviewProcess');
    expect(result).toHaveProperty('deploymentCadence');
    expect(result).toHaveProperty('testingCycle');
    expect(result).toHaveProperty('bugFixProcess');
    expect(result).toHaveProperty('featureProcess');
    expect(result).toHaveProperty('incidentProcess');
    expect(Array.isArray(result.deploymentCadence)).toBe(true);
  });

  it('skips deployment cadence for CLI project type', async () => {
    vi.mocked(p.select).mockResolvedValue('pr-required');
    vi.mocked(p.multiselect).mockResolvedValue([]);
    vi.mocked(p.text)
      .mockResolvedValueOnce('on-commit')
      .mockResolvedValueOnce('triage, fix')
      .mockResolvedValueOnce('spec, branch')
      .mockResolvedValueOnce('page, fix');

    const result = await askWorkflow(createMockWalkthrough('cli'));

    // Deployment cadence should be empty array for CLI projects
    expect(result.deploymentCadence).toEqual([]);
    // multiselect should NOT have been called (skipped)
    expect(p.multiselect).not.toHaveBeenCalled();
  });

  it('skips deployment cadence for library project type', async () => {
    vi.mocked(p.select).mockResolvedValue('pr-required');
    vi.mocked(p.multiselect).mockResolvedValue([]);
    vi.mocked(p.text)
      .mockResolvedValueOnce('on-commit')
      .mockResolvedValueOnce('triage, fix')
      .mockResolvedValueOnce('spec, branch')
      .mockResolvedValueOnce('page, fix');

    const result = await askWorkflow(createMockWalkthrough('library'));

    expect(result.deploymentCadence).toEqual([]);
    expect(p.multiselect).not.toHaveBeenCalled();
  });

  it('calls handleCancel on each prompt result', async () => {
    vi.mocked(p.select).mockResolvedValue('pr-required');
    vi.mocked(p.multiselect).mockResolvedValue(['continuous']);
    vi.mocked(p.text)
      .mockResolvedValueOnce('on-commit')
      .mockResolvedValueOnce('triage')
      .mockResolvedValueOnce('spec')
      .mockResolvedValueOnce('page');

    await askWorkflow(createMockWalkthrough());

    // isCancel should have been called for each prompt result
    expect(p.isCancel).toHaveBeenCalled();
    // At minimum: select + multiselect + 4 text = 6 calls
    expect(vi.mocked(p.isCancel).mock.calls.length).toBeGreaterThanOrEqual(6);
  });
});
