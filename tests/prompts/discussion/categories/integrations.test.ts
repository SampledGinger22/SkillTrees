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

vi.mock('../../../../src/output/generators/integrations/detection.js', () => ({
  detectGitPlatform: vi.fn().mockReturnValue('github'),
}));

vi.mock('../../../../src/output/generators/integrations/curated-list.js', () => ({
  getCuratedServerList: vi.fn().mockReturnValue([
    { name: 'Sentry', description: 'Error monitoring' },
    { name: 'Slack', description: 'Messaging' },
  ]),
}));

import * as p from '@clack/prompts';
import { askIntegrations } from '../../../../src/prompts/discussion/categories/integrations.js';
import { detectGitPlatform } from '../../../../src/output/generators/integrations/detection.js';
import type { WalkthroughResult } from '../../../../src/prompts/walkthrough.js';

function createMockWalkthrough(): WalkthroughResult {
  return {
    stack: {
      language: 'TypeScript',
      framework: 'Express',
      runtime: 'Node.js',
      packageManager: 'npm',
      allDetections: [],
      confidence: {},
    },
    gitConventions: {
      commitFormat: { pattern: 'conventional', description: '', examples: [], confidence: 'HIGH' },
      branchNaming: { pattern: 'prefix', description: '', examples: [], confidence: 'HIGH' },
      remoteUrl: 'https://github.com/user/repo.git',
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
      tree: { name: '.', path: '.', annotation: { purpose: 'root', confidence: 'HIGH' }, fileCount: 5, primaryExtensions: ['.ts'], children: [] },
      totalFiles: 5,
      totalDirectories: 1,
    },
    patterns: { adopted: [], rejected: [], cleanupTasks: [] },
    customSkills: [],
    proceed: true,
  } as unknown as WalkthroughResult;
}

describe('askIntegrations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  it('returns IntegrationAnswers with correct shape', async () => {
    vi.mocked(p.select)
      .mockResolvedValueOnce('github')     // git platform
      .mockResolvedValueOnce('jira');       // ticketing system
    vi.mocked(p.text)
      .mockResolvedValueOnce('https://mycompany.atlassian.net');  // ticketing URL
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce(['coderabbit'])     // review tools
      .mockResolvedValueOnce([]);                // additional servers
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(true);              // PR feedback

    const result = await askIntegrations(createMockWalkthrough());

    expect(result).toHaveProperty('gitPlatform');
    expect(result).toHaveProperty('ticketingSystem');
    expect(result).toHaveProperty('reviewTools');
    expect(result).toHaveProperty('additionalServers');
    expect(result).toHaveProperty('prFeedbackEnabled');
  });

  it('pre-fills git platform from detected value', async () => {
    vi.mocked(detectGitPlatform).mockReturnValue('gitlab');

    vi.mocked(p.select)
      .mockResolvedValueOnce('gitlab')     // git platform
      .mockResolvedValueOnce('none');       // ticketing
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce([])           // review tools
      .mockResolvedValueOnce([]);          // additional servers
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false);

    await askIntegrations(createMockWalkthrough());

    // The first p.select call should have initialValue set to detected platform
    const selectCalls = vi.mocked(p.select).mock.calls;
    expect(selectCalls[0][0]).toHaveProperty('initialValue', 'gitlab');
  });

  it('always prompts for ticketing system', async () => {
    vi.mocked(p.select)
      .mockResolvedValueOnce('none')       // git platform = none
      .mockResolvedValueOnce('none');       // ticketing
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce([])           // review tools
      .mockResolvedValueOnce([]);          // additional servers
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false);

    await askIntegrations(createMockWalkthrough());

    // p.select should be called at least twice (git platform + ticketing)
    expect(p.select).toHaveBeenCalledTimes(2);
    const secondCall = vi.mocked(p.select).mock.calls[1][0];
    expect(secondCall.message).toContain('ticketing');
  });

  it('always prompts for additional integrations', async () => {
    vi.mocked(p.select)
      .mockResolvedValueOnce('github')
      .mockResolvedValueOnce('none');
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce([])           // review tools
      .mockResolvedValueOnce([]);          // additional servers
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false);

    await askIntegrations(createMockWalkthrough());

    // p.multiselect called twice: review tools + additional servers
    expect(p.multiselect).toHaveBeenCalledTimes(2);
  });

  it('asks for custom URL when git platform is other', async () => {
    vi.mocked(p.select)
      .mockResolvedValueOnce('other')      // git platform = other
      .mockResolvedValueOnce('none');       // ticketing
    vi.mocked(p.text)
      .mockResolvedValueOnce('https://custom-git.example.com');  // custom URL
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce([])           // review tools
      .mockResolvedValueOnce([]);          // additional servers
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false);

    const result = await askIntegrations(createMockWalkthrough());

    expect(result.gitPlatform).toBe('other');
    expect(result.gitPlatformUrl).toBe('https://custom-git.example.com');
  });

  it('includes PR feedback enabled in result', async () => {
    vi.mocked(p.select)
      .mockResolvedValueOnce('github')
      .mockResolvedValueOnce('none');
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(true);

    const result = await askIntegrations(createMockWalkthrough());

    expect(result.prFeedbackEnabled).toBe(true);
  });

  it('result structure matches IntegrationAnswers interface', async () => {
    vi.mocked(p.select)
      .mockResolvedValueOnce('github')
      .mockResolvedValueOnce('linear');
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce(['coderabbit', 'sonarqube'])
      .mockResolvedValueOnce(['sentry']);
    vi.mocked(p.confirm)
      .mockResolvedValueOnce(false);

    const result = await askIntegrations(createMockWalkthrough());

    expect(result.gitPlatform).toBe('github');
    expect(result.ticketingSystem).toBe('linear');
    expect(Array.isArray(result.reviewTools)).toBe(true);
    expect(Array.isArray(result.additionalServers)).toBe(true);
    expect(typeof result.prFeedbackEnabled).toBe('boolean');
  });
});
