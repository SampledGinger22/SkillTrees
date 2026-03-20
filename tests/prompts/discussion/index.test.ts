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

vi.mock('../../../src/prompts/discussion/categories/workflow.js', () => ({
  askWorkflow: vi.fn(),
}));
vi.mock('../../../src/prompts/discussion/categories/conventions.js', () => ({
  askConventions: vi.fn(),
}));
vi.mock('../../../src/prompts/discussion/categories/autonomy.js', () => ({
  askAutonomy: vi.fn(),
}));
vi.mock('../../../src/prompts/discussion/categories/tribal.js', () => ({
  askTribal: vi.fn(),
}));
vi.mock('../../../src/prompts/discussion/categories/compliance.js', () => ({
  askCompliance: vi.fn(),
}));
vi.mock('../../../src/prompts/discussion/categories/integrations.js', () => ({
  askIntegrations: vi.fn(),
}));

import * as p from '@clack/prompts';
import { runDiscussion } from '../../../src/prompts/discussion/index.js';
import { askWorkflow } from '../../../src/prompts/discussion/categories/workflow.js';
import { askConventions } from '../../../src/prompts/discussion/categories/conventions.js';
import { askAutonomy } from '../../../src/prompts/discussion/categories/autonomy.js';
import { askTribal } from '../../../src/prompts/discussion/categories/tribal.js';
import { askCompliance } from '../../../src/prompts/discussion/categories/compliance.js';
import { askIntegrations } from '../../../src/prompts/discussion/categories/integrations.js';
import type { WalkthroughResult } from '../../../src/prompts/walkthrough.js';
import type { PersistedState } from '../../../src/state/types.js';
import type {
  WorkflowAnswers,
  ConventionAnswers,
  AutonomyAnswers,
  TribalAnswers,
  ComplianceAnswers,
} from '../../../src/prompts/discussion/types.js';
import type { IntegrationAnswers } from '../../../src/output/generators/integrations/types.js';

const mockWorkflow: WorkflowAnswers = {
  codeReviewProcess: 'pr-required',
  deploymentCadence: ['continuous'],
  testingCycle: 'on-commit',
  bugFixProcess: 'triage, fix, test',
  featureProcess: 'spec, branch, implement',
  incidentProcess: 'page, fix, postmortem',
};

const mockConventions: ConventionAnswers = {
  approvalProcess: '2 approvals',
  ticketWorkflow: 'Jira tickets',
  namingStandards: 'snake_case tables',
  additionalConventions: '',
};

const mockAutonomy: AutonomyAnswers = {
  shouldDo: ['run-tests', 'fix-lint'],
  shouldNotDo: ['modify-ci'],
  trustLevel: 'standard',
  customBoundaries: '',
};

const mockTribal: TribalAnswers = {
  undocumentedPatterns: 'Use legacy API',
  gotchas: 'Watch out for timezone issues',
  historicalContext: '',
};

const mockCompliance: ComplianceAnswers = {
  frameworks: ['hipaa'],
  consequences: ['No PHI in logs'],
  customRequirements: '',
};

const mockIntegrations: IntegrationAnswers = {
  gitPlatform: 'github',
  ticketingSystem: 'jira',
  reviewTools: ['coderabbit'],
  additionalServers: [],
  prFeedbackEnabled: true,
};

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

describe('runDiscussion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(p.isCancel).mockReturnValue(false);
    vi.mocked(askWorkflow).mockResolvedValue(mockWorkflow);
    vi.mocked(askConventions).mockResolvedValue(mockConventions);
    vi.mocked(askAutonomy).mockResolvedValue(mockAutonomy);
    vi.mocked(askTribal).mockResolvedValue(mockTribal);
    vi.mocked(askCompliance).mockResolvedValue(mockCompliance);
    vi.mocked(askIntegrations).mockResolvedValue(mockIntegrations);
  });

  it('fresh run calls all 5 category functions', async () => {
    const result = await runDiscussion(createMockWalkthrough(), null);

    expect(askWorkflow).toHaveBeenCalledTimes(1);
    expect(askConventions).toHaveBeenCalledTimes(1);
    expect(askAutonomy).toHaveBeenCalledTimes(1);
    expect(askTribal).toHaveBeenCalledTimes(1);
    expect(askCompliance).toHaveBeenCalledTimes(1);

    expect(result.workflow).toEqual(mockWorkflow);
    expect(result.conventions).toEqual(mockConventions);
    expect(result.autonomy).toEqual(mockAutonomy);
    expect(result.tribal).toEqual(mockTribal);
    expect(result.compliance).toEqual(mockCompliance);
  });

  it('calls p.intro with context gathering title', async () => {
    await runDiscussion(createMockWalkthrough(), null);
    expect(p.intro).toHaveBeenCalledWith(expect.stringContaining('Context Gathering'));
  });

  it('re-run with existing state shows summary and selective re-do', async () => {
    const existingState: PersistedState = {
      version: '1.0',
      timestamp: '2026-01-01',
      scanResults: {},
      userOverrides: {},
      adoptedPatterns: [],
      discussionAnswers: {
        workflow: mockWorkflow,
        conventions: mockConventions,
        autonomy: mockAutonomy,
        tribal: mockTribal,
        compliance: mockCompliance,
      },
    } as PersistedState & { discussionAnswers: unknown };

    // User selects only workflow to re-do
    vi.mocked(p.multiselect).mockResolvedValue(['workflow']);

    const result = await runDiscussion(createMockWalkthrough(), existingState);

    // Only workflow should have been re-asked
    expect(askWorkflow).toHaveBeenCalledTimes(1);
    // Others should NOT have been called
    expect(askConventions).not.toHaveBeenCalled();
    expect(askAutonomy).not.toHaveBeenCalled();
    expect(askTribal).not.toHaveBeenCalled();
    expect(askCompliance).not.toHaveBeenCalled();

    // All results should be present (preserved from state for non-selected)
    expect(result.workflow).toEqual(mockWorkflow);
    expect(result.conventions).toEqual(mockConventions);
    expect(result.autonomy).toEqual(mockAutonomy);
  });

  it('re-run preserves unselected category answers from state', async () => {
    const customConventions: ConventionAnswers = {
      approvalProcess: 'CUSTOM',
      ticketWorkflow: 'CUSTOM',
      namingStandards: 'CUSTOM',
      additionalConventions: 'CUSTOM',
    };

    const existingState: PersistedState = {
      version: '1.0',
      timestamp: '2026-01-01',
      scanResults: {},
      userOverrides: {},
      adoptedPatterns: [],
      discussionAnswers: {
        workflow: mockWorkflow,
        conventions: customConventions,
        autonomy: mockAutonomy,
        tribal: mockTribal,
        compliance: mockCompliance,
      },
    } as PersistedState & { discussionAnswers: unknown };

    // User selects only tribal to re-do
    vi.mocked(p.multiselect).mockResolvedValue(['tribal']);

    const result = await runDiscussion(createMockWalkthrough(), existingState);

    // Conventions should be preserved from state (custom values)
    expect(result.conventions).toEqual(customConventions);
    // Tribal should be from the re-ask
    expect(askTribal).toHaveBeenCalledTimes(1);
    expect(result.tribal).toEqual(mockTribal);
  });

  it('cancel propagation exits gracefully', async () => {
    vi.mocked(askWorkflow).mockRejectedValue(new Error('EXIT'));

    await expect(runDiscussion(createMockWalkthrough(), null)).rejects.toThrow('EXIT');
  });
});
