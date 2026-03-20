import { describe, it, expect } from 'vitest';
import { generateClaudeMd } from '../../../src/output/generators/claude-md.js';
import { MARKER_START, MARKER_END } from '../../../src/output/merge.js';
import type { WalkthroughResult } from '../../../src/prompts/walkthrough.js';
import type { DiscussionResult } from '../../../src/prompts/discussion/types.js';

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
        examples: ['feat(auth): add login endpoint', 'fix(db): handle null values'],
        regex: '^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\\(.+\\))?: .+',
        confidence: 'HIGH',
      },
      branchNaming: {
        pattern: 'type/description',
        description: 'Type-prefixed branches (feature/xyz, fix/abc)',
        examples: ['feature/add-auth', 'fix/null-pointer'],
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
    patterns: {
      adopted: [],
      rejected: [],
      confirmed: [],
    },
    customSkills: [],
    proceed: true,
    ...overrides,
  };
}

function makeDiscussion(overrides?: Partial<DiscussionResult>): DiscussionResult {
  return {
    workflow: {
      codeReviewProcess: 'PR required with 1 approval',
      deploymentCadence: ['weekly'],
      testingCycle: 'Tests run in CI before merge',
      bugFixProcess: 'Create branch, fix, test, PR',
      featureProcess: 'Ticket -> branch -> implement -> test -> PR',
      incidentProcess: 'Hotfix branch -> fix -> deploy',
    },
    conventions: {
      approvalProcess: '1 reviewer required',
      ticketWorkflow: 'Jira tickets with story points',
      namingStandards: 'camelCase for variables, PascalCase for types',
      additionalConventions: '',
    },
    autonomy: {
      shouldDo: ['Write tests', 'Follow conventions', 'Run linter'],
      shouldNotDo: ['Push directly to main', 'Delete branches without asking'],
      trustLevel: 'standard',
      customBoundaries: '',
    },
    tribal: {
      undocumentedPatterns: 'Services must not import from controllers',
      gotchas: 'Database migrations must be backward-compatible',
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

describe('generateClaudeMd', () => {
  it('returns output under 200 lines with typical scan data', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    const lineCount = result.split('\n').length;
    expect(lineCount).toBeLessThanOrEqual(200);
  });

  it('returns output under 200 lines with maximal scan data', () => {
    const maxDiscussion = makeDiscussion({
      autonomy: {
        shouldDo: ['Write tests', 'Follow conventions', 'Run linter', 'Update docs', 'Check types'],
        shouldNotDo: [
          'Push to main',
          'Delete branches',
          'Modify CI',
          'Change DB schema',
          'Edit configs',
        ],
        trustLevel: 'strict',
        customBoundaries: 'Never modify production database directly',
      },
      tribal: {
        undocumentedPatterns:
          'Services must not import from controllers. Models use factory pattern.',
        gotchas: 'Database migrations must be backward-compatible. Redis cache expires in 5 min.',
        historicalContext:
          'The auth module was rewritten in 2024. Legacy code in /old is deprecated.',
      },
      compliance: {
        frameworks: ['HIPAA', 'SOC2', 'PCI-DSS'],
        consequences: [
          'HIPAA: No PHI in logs, encryption-at-rest required',
          'SOC2: Audit trail for all data access',
          'PCI-DSS: No raw card numbers in code',
        ],
        customRequirements: 'All data must be encrypted in transit and at rest',
      },
    });
    const result = generateClaudeMd(makeWalkthrough(), maxDiscussion);
    const lineCount = result.split('\n').length;
    expect(lineCount).toBeLessThanOrEqual(200);
  });

  it('wraps output in skilltrees markers', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toContain(MARKER_START);
    expect(result).toContain(MARKER_END);
    expect(result.indexOf(MARKER_START)).toBeLessThan(result.indexOf(MARKER_END));
  });

  it('includes git conventions as enforced rules', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toMatch(/ALWAYS/i);
    expect(result.toLowerCase()).toContain('conventional');
    // Should reference branch naming pattern
    expect(result).toContain('type/description');
  });

  it('includes workflow summary', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    // Workflow summary should mention the understand -> validate -> implement flow
    expect(result).toContain('understand');
    expect(result).toContain('implement');
    expect(result).toContain('verify');
  });

  it('includes references to .claude/docs/ paths', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toContain('.claude/docs/');
  });

  it('includes references to skill files', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    // References section should point to skill files
    expect(result).toContain('.claude/');
  });

  it('includes build/test/lint commands', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toContain('npm test');
    expect(result).toContain('npm run lint');
    expect(result).toContain('npm run build');
  });

  it('includes code conventions', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toContain('camelCase');
    expect(result).toContain('single');
    expect(result).toContain('2 spaces');
  });

  it('includes knowledge validation instruction (Layer 1)', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toMatch(/[Bb]efore modifying code/);
    expect(result).toContain('.claude/docs/');
  });

  it('omits empty compliance section when no frameworks selected', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    // With no compliance frameworks, should not have compliance header
    // But constraints section should still exist (from autonomy)
    const lines = result.split('\n');
    const complianceLine = lines.find((l) => l.toLowerCase().includes('compliance'));
    // No standalone compliance section header when empty
    expect(complianceLine).toBeUndefined();
  });

  it('includes compliance rules when frameworks are selected', () => {
    const discussion = makeDiscussion({
      compliance: {
        frameworks: ['HIPAA'],
        consequences: ['No PHI in logs, encryption-at-rest required'],
        customRequirements: '',
      },
    });
    const result = generateClaudeMd(makeWalkthrough(), discussion);
    expect(result.toLowerCase()).toContain('hipaa');
  });

  it('includes project header with name and type', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    // Should have a markdown heading
    expect(result).toMatch(/^<!-- skilltrees:generated -->\n# /);
    expect(result).toContain('TypeScript');
  });

  it('includes directory structure summary', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toContain('src/api');
    expect(result).toContain('src/services');
  });

  it('includes autonomy boundaries', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toContain('Write tests');
    expect(result).toContain('Push directly to main');
  });

  it('includes tribal knowledge when present', () => {
    const result = generateClaudeMd(makeWalkthrough(), makeDiscussion());
    expect(result).toContain('Services must not import from controllers');
  });
});
