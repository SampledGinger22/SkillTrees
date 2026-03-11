import type { WalkthroughResult } from '../../../../src/prompts/walkthrough.js';
import type { DiscussionResult } from '../../../../src/prompts/discussion/types.js';

export function makeWalkthrough(overrides?: Partial<WalkthroughResult>): WalkthroughResult {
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
        children: [],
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

export function makeDiscussion(overrides?: Partial<DiscussionResult>): DiscussionResult {
  return {
    workflow: {
      codeReviewProcess: 'PR review required',
      deploymentCadence: ['weekly'],
      testingCycle: 'CI on every push',
      bugFixProcess: 'Triage, fix, test, PR',
      featureProcess: 'Spec, implement, test, PR',
      incidentProcess: 'Hotfix branch, deploy, postmortem',
    },
    conventions: {
      approvalProcess: '1 approval required',
      ticketWorkflow: 'Jira board',
      namingStandards: 'camelCase for code, kebab-case for files',
      additionalConventions: '',
    },
    autonomy: {
      shouldDo: ['write tests', 'run linter'],
      shouldNotDo: ['push to main', 'delete branches'],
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
    ...overrides,
  };
}
