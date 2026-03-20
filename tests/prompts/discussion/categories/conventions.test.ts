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
import { askConventions } from '../../../../src/prompts/discussion/categories/conventions.js';
import type { WalkthroughResult } from '../../../../src/prompts/walkthrough.js';

function createMockWalkthrough(): WalkthroughResult {
  return {
    stack: {
      language: 'TypeScript',
      framework: 'Express',
      runtime: 'Node.js',
      packageManager: 'npm',
      projectType: 'api',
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

describe('askConventions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  it('returns ConventionAnswers with correct shape', async () => {
    vi.mocked(p.text)
      .mockResolvedValueOnce('2 approvals required')
      .mockResolvedValueOnce('Jira ticket in branch name')
      .mockResolvedValueOnce('PascalCase for components')
      .mockResolvedValueOnce('None');

    const result = await askConventions(createMockWalkthrough());

    expect(result).toHaveProperty('approvalProcess');
    expect(result).toHaveProperty('ticketWorkflow');
    expect(result).toHaveProperty('namingStandards');
    expect(result).toHaveProperty('additionalConventions');
    expect(result.approvalProcess).toBe('2 approvals required');
  });

  it('calls handleCancel on each prompt result', async () => {
    vi.mocked(p.text)
      .mockResolvedValueOnce('process')
      .mockResolvedValueOnce('workflow')
      .mockResolvedValueOnce('naming')
      .mockResolvedValueOnce('none');

    await askConventions(createMockWalkthrough());

    // 4 text prompts = at least 4 isCancel calls
    expect(vi.mocked(p.isCancel).mock.calls.length).toBeGreaterThanOrEqual(4);
  });
});
