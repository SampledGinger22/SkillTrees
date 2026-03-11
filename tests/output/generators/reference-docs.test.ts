import { describe, it, expect } from 'vitest';
import { generateReferenceDocs } from '../../../src/output/generators/reference-docs.js';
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
        examples: ['feat(auth): add login endpoint'],
        regex: '^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\\(.+\\))?: .+',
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
    patterns: { adopted: [], rejected: [], confirmed: [] },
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
      ticketWorkflow: 'Jira tickets',
      namingStandards: 'camelCase for variables',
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
    ...overrides,
  };
}

describe('generateReferenceDocs', () => {
  it('returns an array of {path, content} tuples', () => {
    const result = generateReferenceDocs(makeWalkthrough(), makeDiscussion());
    expect(Array.isArray(result)).toBe(true);
    for (const item of result) {
      expect(item).toHaveProperty('path');
      expect(item).toHaveProperty('content');
      expect(typeof item.path).toBe('string');
      expect(typeof item.content).toBe('string');
    }
  });

  it('uses file:line pointer format in architecture docs, never copies code', () => {
    const result = generateReferenceDocs(makeWalkthrough(), makeDiscussion());
    const archDocs = result.filter((r) => r.path.includes('architecture/'));
    expect(archDocs.length).toBeGreaterThan(0);
    for (const doc of archDocs) {
      // Should reference with pointer format
      expect(doc.content).toMatch(/see\s+\S+/i);
    }
  });

  it('creates convention docs from git and code conventions', () => {
    const result = generateReferenceDocs(makeWalkthrough(), makeDiscussion());
    const convDocs = result.filter((r) => r.path.includes('conventions/'));
    expect(convDocs.length).toBeGreaterThan(0);
    // Should have git conventions doc
    const gitDoc = convDocs.find((d) => d.path.includes('git'));
    expect(gitDoc).toBeDefined();
    expect(gitDoc!.content).toContain('conventional');
  });

  it('produces no compliance docs when no frameworks selected', () => {
    const result = generateReferenceDocs(makeWalkthrough(), makeDiscussion());
    const complianceDocs = result.filter((r) => r.path.includes('compliance/'));
    expect(complianceDocs.length).toBe(0);
  });

  it('produces compliance docs when frameworks are selected', () => {
    const discussion = makeDiscussion({
      compliance: {
        frameworks: ['HIPAA', 'SOC2'],
        consequences: [
          'HIPAA: No PHI in logs',
          'SOC2: Audit trail required',
        ],
        customRequirements: 'Encrypt all data at rest',
      },
    });
    const result = generateReferenceDocs(makeWalkthrough(), discussion);
    const complianceDocs = result.filter((r) => r.path.includes('compliance/'));
    expect(complianceDocs.length).toBeGreaterThan(0);
  });

  it('file paths are correct relative to .claude/', () => {
    const result = generateReferenceDocs(makeWalkthrough(), makeDiscussion());
    for (const item of result) {
      expect(item.path).toMatch(/^\.claude\/docs\//);
    }
  });

  it('produces no empty files', () => {
    const result = generateReferenceDocs(makeWalkthrough(), makeDiscussion());
    for (const item of result) {
      expect(item.content.trim().length).toBeGreaterThan(0);
    }
  });
});
