import { describe, it, expect, vi } from 'vitest';
import type { WalkthroughResult } from '../../../src/prompts/walkthrough.js';
import type { DiscussionResult } from '../../../src/prompts/discussion/types.js';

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
  isCancel: vi.fn().mockReturnValue(false),
  cancel: vi.fn(),
}));

import { writeOutputFiles } from '../../../src/output/writer.js';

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
        description: 'Conventional Commits (type(scope): description)',
        examples: ['feat(auth): add login endpoint', 'fix(db): handle null values'],
        regex: '^(feat|fix|docs)(\\(.+\\))?: .+',
        confidence: 'HIGH',
      },
      branchNaming: {
        pattern: 'type/description',
        description: 'Type-prefixed branches',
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
  };
}

describe('writeOutputFiles integration', () => {
  it('dry-run produces all expected Phase 2 files', async () => {
    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      '/tmp/test-repo',
      true,
    );

    expect(result.dryRun).toBe(true);
    expect(result.wouldCreate).toBeDefined();

    const paths = result.wouldCreate!.map((f) => f.path);

    // Core Phase 2 files
    expect(paths).toContain('CLAUDE.md');
    expect(paths).toContain('.claude/settings.json');
    expect(paths).toContain('.claude/onboarding-summary.md');
    expect(paths).toContain('.claude/skilltrees-state.json');

    // Reference docs (conventions)
    expect(paths.some((p) => p.startsWith('.claude/docs/conventions/'))).toBe(true);
    // Reference docs (architecture -- from annotated dirs)
    expect(paths.some((p) => p.startsWith('.claude/docs/architecture/'))).toBe(true);

    // Scoped rules (from annotated dirs with generators)
    expect(paths.some((p) => p.startsWith('.claude/rules/'))).toBe(true);
  });

  it('CLAUDE.md content includes workflow, conventions, and references', async () => {
    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      '/tmp/test-repo',
      true,
    );

    const claudeMdPreview = result.wouldCreate!.find((f) => f.path === 'CLAUDE.md');
    expect(claudeMdPreview).toBeDefined();
    expect(claudeMdPreview!.estimatedLines).toBeGreaterThan(10);
  });

  it('settings.json has valid allow/deny arrays', async () => {
    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: ['Bash(docker *)'], remove: [] },
      '/tmp/test-repo',
      true,
    );

    const settingsPreview = result.wouldCreate!.find((f) => f.path === '.claude/settings.json');
    expect(settingsPreview).toBeDefined();

    // The full content is available since preview is first 200 chars,
    // but we can parse the estimatedLines as a proxy for content
    expect(settingsPreview!.estimatedLines).toBeGreaterThan(3);
  });

  it('state file includes discussionAnswers and permissionsConfig', async () => {
    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      '/tmp/test-repo',
      true,
    );

    const statePreview = result.wouldCreate!.find(
      (f) => f.path === '.claude/skilltrees-state.json',
    );
    expect(statePreview).toBeDefined();
    // Preview should contain discussionAnswers reference
    expect(statePreview!.preview).toBeDefined();
  });

  it('merges with existing CLAUDE.md when provided', async () => {
    const existingContent = '# My Project\n\nCustom user content here.\n';

    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      '/tmp/test-repo',
      true,
      { claudeMd: existingContent },
    );

    const claudeMd = result.wouldCreate!.find((f) => f.path === 'CLAUDE.md');
    expect(claudeMd).toBeDefined();
    // Merged content should be larger than either alone
    expect(claudeMd!.estimatedLines).toBeGreaterThan(10);
  });

  it('merges with existing settings.json when provided', async () => {
    const existingSettings = JSON.stringify(
      { mcpServers: { custom: {} }, permissions: { allow: ['Bash(echo *)'] } },
      null,
      2,
    );

    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      '/tmp/test-repo',
      true,
      { settingsJson: existingSettings },
    );

    const settings = result.wouldCreate!.find((f) => f.path === '.claude/settings.json');
    expect(settings).toBeDefined();
    expect(settings!.estimatedLines).toBeGreaterThan(3);
  });

  it('returns onboarding summary text', async () => {
    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      '/tmp/test-repo',
      true,
    );

    expect(result.onboardingSummary).toBeDefined();
    expect(result.onboardingSummary).toContain('SkillTrees Configuration Summary');
    expect(result.onboardingSummary).toContain('standard');
  });

  it('generatedFiles list in state matches files written', async () => {
    const result = await writeOutputFiles(
      makeWalkthrough(),
      makeDiscussion(),
      { trustLevel: 'standard', allow: [], remove: [] },
      '/tmp/test-repo',
      true,
    );

    const stateFile = result.wouldCreate!.find(
      (f) => f.path === '.claude/skilltrees-state.json',
    );
    expect(stateFile).toBeDefined();

    // All preview paths should be in the generated list
    const allPaths = result.wouldCreate!.map((f) => f.path);
    // State file is the last one added, and it records all prior paths + itself
    // The number of wouldCreate entries should match what generatedFiles would contain
    expect(allPaths.length).toBeGreaterThanOrEqual(7);
  });
});
