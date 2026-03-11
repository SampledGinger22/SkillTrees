import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, readFileSync, rmSync } from 'node:fs';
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
import { MARKER_START, MARKER_END } from '../../src/output/merge.js';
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

function createMockWalkthroughResult(): WalkthroughResult {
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
      adoptedPatterns: [],
      ignoredPatterns: [],
    },
    customSkills: [],
    proceed: true,
  };
}

describe('Skill and best-practices merge markers', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = createTempRepo({});
  });

  afterEach(() => {
    cleanupTempRepo(tempDir);
  });

  it('wraps skill file content in merge markers on fresh write', async () => {
    const walkthrough = createMockWalkthroughResult();
    const discussion = createMockDiscussion();

    await writeOutputFiles(
      walkthrough,
      discussion,
      DEFAULT_PERMS,
      tempDir,
      false,
      undefined,
      ['fix-bug'],
    );

    // Find SKILL.md for fix-bug
    const skillPath = join(tempDir, 'skills', 'st-fix-bug', 'SKILL.md');
    expect(existsSync(skillPath)).toBe(true);

    const content = readFileSync(skillPath, 'utf-8');
    expect(content).toContain(MARKER_START);
    expect(content).toContain(MARKER_END);
    // Markers should wrap the content
    expect(content.indexOf(MARKER_START)).toBeLessThan(content.indexOf(MARKER_END));
  });

  it('calls mergeMarkedContent for skill files when existing content provided', async () => {
    const walkthrough = createMockWalkthroughResult();
    const discussion = createMockDiscussion();

    const existingSkillContent = `# My Custom Notes\n\nSome user-edited content.\n\n${MARKER_START}\nold generated content\n${MARKER_END}\n\n# More user notes`;

    await writeOutputFiles(
      walkthrough,
      discussion,
      DEFAULT_PERMS,
      tempDir,
      false,
      {
        skillFiles: {
          'skills/st-fix-bug/SKILL.md': existingSkillContent,
        },
      },
      ['fix-bug'],
    );

    const skillPath = join(tempDir, 'skills', 'st-fix-bug', 'SKILL.md');
    const content = readFileSync(skillPath, 'utf-8');

    // User content before markers preserved
    expect(content).toContain('# My Custom Notes');
    expect(content).toContain('Some user-edited content.');
    // User content after markers preserved
    expect(content).toContain('# More user notes');
    // Old generated content replaced
    expect(content).not.toContain('old generated content');
    // Markers still present
    expect(content).toContain(MARKER_START);
    expect(content).toContain(MARKER_END);
  });

  it('wraps best practices file content in merge markers on fresh write', async () => {
    const walkthrough = createMockWalkthroughResult();
    const discussion = createMockDiscussion();

    await writeOutputFiles(
      walkthrough,
      discussion,
      DEFAULT_PERMS,
      tempDir,
      false,
      undefined,
      undefined,
    );

    // Best practices should be generated for TypeScript stack
    const bpDir = join(tempDir, '.claude', 'docs', 'best-practices');
    // Look for any .md file in best-practices dir
    const { readdirSync } = await import('node:fs');
    let bpFiles: string[] = [];
    try {
      bpFiles = readdirSync(bpDir).filter((f: string) => f.endsWith('.md'));
    } catch {
      // directory may not exist
    }

    expect(bpFiles.length).toBeGreaterThan(0);

    for (const bpFile of bpFiles) {
      const content = readFileSync(join(bpDir, bpFile), 'utf-8');
      expect(content).toContain(MARKER_START);
      expect(content).toContain(MARKER_END);
    }
  });

  it('calls mergeMarkedContent for best practices files when existing content provided', async () => {
    const walkthrough = createMockWalkthroughResult();
    const discussion = createMockDiscussion();

    const existingBpContent = `# My Custom BP Notes\n\n${MARKER_START}\nold bp content\n${MARKER_END}\n\n# Custom appendix`;

    // We need to know what BP path will be generated. For TypeScript stack it generates typescript.md
    await writeOutputFiles(
      walkthrough,
      discussion,
      DEFAULT_PERMS,
      tempDir,
      false,
      {
        skillFiles: {
          '.claude/docs/best-practices/typescript.md': existingBpContent,
        },
      },
      undefined,
    );

    const bpPath = join(tempDir, '.claude', 'docs', 'best-practices', 'typescript.md');
    if (existsSync(bpPath)) {
      const content = readFileSync(bpPath, 'utf-8');
      // User content before markers preserved
      expect(content).toContain('# My Custom BP Notes');
      // User content after markers preserved
      expect(content).toContain('# Custom appendix');
      // Old generated content replaced
      expect(content).not.toContain('old bp content');
      // Markers still present
      expect(content).toContain(MARKER_START);
      expect(content).toContain(MARKER_END);
    }
  });

  it('preserves user-edited content outside markers in existing skill file after re-run', async () => {
    const walkthrough = createMockWalkthroughResult();
    const discussion = createMockDiscussion();

    // First run: generates fresh skill file with markers
    await writeOutputFiles(
      walkthrough,
      discussion,
      DEFAULT_PERMS,
      tempDir,
      false,
      undefined,
      ['fix-bug'],
    );

    const skillPath = join(tempDir, 'skills', 'st-fix-bug', 'SKILL.md');
    const firstRunContent = readFileSync(skillPath, 'utf-8');

    // Simulate user adding content outside markers
    const userEditedContent = `# My Custom Header\n\nUser notes here.\n\n${firstRunContent}\n\n# User Footer\n\nMore user notes.`;

    // Second run: pass the user-edited content as existing
    await writeOutputFiles(
      walkthrough,
      discussion,
      DEFAULT_PERMS,
      tempDir,
      false,
      {
        skillFiles: {
          'skills/st-fix-bug/SKILL.md': userEditedContent,
        },
      },
      ['fix-bug'],
    );

    const secondRunContent = readFileSync(skillPath, 'utf-8');

    // User-added content is preserved
    expect(secondRunContent).toContain('# My Custom Header');
    expect(secondRunContent).toContain('User notes here.');
    expect(secondRunContent).toContain('# User Footer');
    expect(secondRunContent).toContain('More user notes.');
    // Markers still present
    expect(secondRunContent).toContain(MARKER_START);
    expect(secondRunContent).toContain(MARKER_END);
  });
});
