import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock @clack/prompts before any imports that use it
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
  confirm: vi.fn(),
  isCancel: vi.fn().mockReturnValue(false),
  cancel: vi.fn(),
}));

import * as p from '@clack/prompts';
import type { ScanContext } from '../../src/pipeline/context.js';

// We need to import these after mocks are set up
// The implementations will be created by the GREEN phase

function createMockScanContext(): ScanContext {
  return {
    repoRoot: '/tmp/test-repo',
    dryRun: false,
    results: [
      {
        scanner: 'stack-detector',
        category: 'stack',
        data: {
          language: 'TypeScript',
          framework: 'Next.js',
          runtime: 'Node.js',
          packageManager: 'npm',
          testCommand: 'vitest run',
          lintCommand: 'eslint .',
          buildCommand: 'tsup',
          allDetections: [],
          confidence: {
            language: 'HIGH',
            framework: 'HIGH',
            runtime: 'HIGH',
            packageManager: 'HIGH',
            testCommand: 'HIGH',
            lintCommand: 'MEDIUM',
            buildCommand: 'HIGH',
          },
        },
        confidence: 'HIGH',
        warnings: [],
        errors: [],
      },
      {
        scanner: 'git-conventions',
        category: 'git-conventions',
        data: {
          commitFormat: {
            pattern: 'conventional-commits',
            description: 'Conventional Commits',
            examples: ['feat: add login', 'fix: null check'],
            confidence: 'HIGH',
          },
          branchNaming: {
            pattern: 'prefix-based',
            description: 'Branch naming: feature/*, fix/*',
            examples: ['feature/login', 'fix/null-check'],
            confidence: 'MEDIUM',
          },
        },
        confidence: 'HIGH',
        warnings: [],
        errors: [],
      },
      {
        scanner: 'code-conventions',
        category: 'code-conventions',
        data: {
          naming: { value: 'camelCase', confidence: 'HIGH' },
          indentation: { value: '2-space', confidence: 'HIGH' },
          quotes: { value: 'single', confidence: 'HIGH' },
          importPatterns: { barrelExports: true },
          configFilesUsed: ['.editorconfig'],
          filesAnalyzed: 25,
        },
        confidence: 'HIGH',
        warnings: [],
        errors: [],
      },
      {
        scanner: 'structure-mapper',
        category: 'structure',
        data: {
          tree: {
            name: '.',
            path: '.',
            annotation: { purpose: 'Project root', confidence: 'HIGH' },
            fileCount: 5,
            primaryExtensions: ['.ts'],
            children: [
              {
                name: 'src',
                path: 'src',
                annotation: { purpose: 'Application source code', confidence: 'HIGH' },
                fileCount: 10,
                primaryExtensions: ['.ts'],
                children: [],
              },
            ],
          },
          totalFiles: 15,
          totalDirectories: 3,
        },
        confidence: 'HIGH',
        warnings: [],
        errors: [],
      },
      {
        scanner: 'pattern-detector',
        category: 'patterns',
        data: {
          patterns: [
            {
              name: 'named-exports',
              description: 'Prefers named exports over default exports',
              category: 'exports',
              adoptionRate: 85,
              status: 'adopted',
              adherentFiles: ['src/a.ts', 'src/b.ts'],
              nonAdherentFiles: ['src/c.ts'],
            },
            {
              name: 'try-catch',
              description: 'Uses try-catch for error handling',
              category: 'error-handling',
              adoptionRate: 55,
              status: 'partial',
              adherentFiles: ['src/a.ts'],
              nonAdherentFiles: ['src/b.ts'],
            },
          ],
        },
        confidence: 'MEDIUM',
        warnings: [],
        errors: [],
      },
    ],
    warnings: [],
    userOverrides: {},
  };
}

describe('Walkthrough', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default mock behavior: accept all defaults
    vi.mocked(p.text).mockResolvedValue('accepted');
    vi.mocked(p.select).mockResolvedValue('accept');
    vi.mocked(p.confirm).mockResolvedValue(true);
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  describe('shared utilities', () => {
    it('confidenceLabel returns colored labels for HIGH, MEDIUM, LOW', async () => {
      const { confidenceLabel } = await import('../../src/prompts/shared.js');
      const high = confidenceLabel('HIGH');
      const med = confidenceLabel('MEDIUM');
      const low = confidenceLabel('LOW');
      expect(high).toContain('HIGH');
      expect(med).toContain('MED');
      expect(low).toContain('LOW');
    });

    it('presentField uses text input for LOW confidence', async () => {
      const { presentField } = await import('../../src/prompts/shared.js');
      vi.mocked(p.text).mockResolvedValue('user value');
      const result = await presentField('language', 'unknown', 'LOW');
      expect(p.text).toHaveBeenCalled();
      expect(result).toBe('user value');
    });

    it('presentField uses select for HIGH/MEDIUM confidence', async () => {
      const { presentField } = await import('../../src/prompts/shared.js');
      vi.mocked(p.select).mockResolvedValue('accept');
      const result = await presentField('language', 'TypeScript', 'HIGH');
      expect(p.select).toHaveBeenCalled();
      expect(result).toBe('TypeScript');
    });

    it('handleCancel exits when isCancel returns true', async () => {
      const { handleCancel } = await import('../../src/prompts/shared.js');
      vi.mocked(p.isCancel).mockReturnValue(true);
      const mockExit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
      handleCancel(Symbol('cancel'));
      expect(p.cancel).toHaveBeenCalledWith('Operation cancelled.');
      expect(mockExit).toHaveBeenCalledWith(0);
      mockExit.mockRestore();
    });
  });

  describe('runWalkthrough', () => {
    it('calls category confirmations in locked order: stack, git, code, structure, patterns, summary', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      const callOrder: string[] = [];

      // Track order by spying on p.log.step calls (each category logs its step)
      vi.mocked(p.log.step).mockImplementation((msg: string) => {
        callOrder.push(msg);
      });

      vi.mocked(p.confirm).mockResolvedValue(true);

      const result = await runWalkthrough(context);

      // Verify step order contains the right sequence
      expect(callOrder[0]).toContain('1/6');
      expect(callOrder[0]).toContain('Stack');
      expect(callOrder[1]).toContain('2/6');
      expect(callOrder[1]).toContain('Git');
      expect(callOrder[2]).toContain('3/6');
      expect(callOrder[2]).toContain('Code');
      expect(callOrder[3]).toContain('4/6');
      expect(callOrder[3]).toContain('Structure');
      expect(callOrder[4]).toContain('5/6');
      expect(callOrder[4]).toContain('Pattern');
      expect(callOrder[5]).toContain('6/6');
      expect(callOrder[5]).toContain('Summary');
      expect(result.proceed).toBe(true);
    });

    it('shows confidence indicators for each field', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      vi.mocked(p.confirm).mockResolvedValue(true);

      await runWalkthrough(context);

      // presentField should have been called, which uses either text or select
      const selectCalls = vi.mocked(p.select).mock.calls;
      const textCalls = vi.mocked(p.text).mock.calls;
      expect(selectCalls.length + textCalls.length).toBeGreaterThan(0);
    });

    it('opens text input for LOW confidence fields with best guess as default', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      // Make one field LOW confidence
      const stackData = context.results[0].data as Record<string, unknown>;
      const conf = stackData['confidence'] as Record<string, string>;
      conf['lintCommand'] = 'LOW';
      vi.mocked(p.text).mockResolvedValue('eslint .');
      vi.mocked(p.confirm).mockResolvedValue(true);

      await runWalkthrough(context);

      // text should have been called for the LOW confidence field
      expect(p.text).toHaveBeenCalled();
    });

    it('shows HIGH/MEDIUM fields as accept/edit choice', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      vi.mocked(p.select).mockResolvedValue('accept');
      vi.mocked(p.confirm).mockResolvedValue(true);

      await runWalkthrough(context);

      // select should have been called for HIGH confidence fields
      expect(p.select).toHaveBeenCalled();
    });

    it('shows partial patterns (40-70%) with adopt/ignore choice', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      vi.mocked(p.select).mockResolvedValue('adopt');
      vi.mocked(p.confirm).mockResolvedValue(true);

      await runWalkthrough(context);

      // Select should be called with adopt/ignore options for partial patterns
      const selectCalls = vi.mocked(p.select).mock.calls;
      const patternCall = selectCalls.find((call) => {
        const opts = call[0] as { options?: Array<{ value: string }> };
        return opts.options?.some((o) => o.value === 'adopt');
      });
      expect(patternCall).toBeDefined();
    });

    it('shows auto-adopted patterns (>70%) for confirmation', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      vi.mocked(p.select).mockResolvedValue('adopt');
      vi.mocked(p.confirm).mockResolvedValue(true);

      await runWalkthrough(context);

      // Adopted patterns should also appear in the walkthrough (not silently accepted)
      const logInfoCalls = vi.mocked(p.log.info).mock.calls;
      const adoptedCall = logInfoCalls.find((call) =>
        String(call[0]).includes('named-exports'),
      );
      expect(adoptedCall).toBeDefined();
    });

    it('shows final summary with all confirmed values and asks proceed/cancel', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      vi.mocked(p.confirm).mockResolvedValue(true);

      const result = await runWalkthrough(context);

      // confirm should have been called for the summary proceed question
      expect(p.confirm).toHaveBeenCalled();
      expect(result.proceed).toBe(true);
    });

    it('exits gracefully when user cancels at any point', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      vi.mocked(p.isCancel).mockReturnValue(true);
      vi.mocked(p.select).mockResolvedValue(Symbol('cancel'));
      const mockExit = vi.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('EXIT');
      });

      await expect(runWalkthrough(context)).rejects.toThrow('EXIT');

      expect(p.cancel).toHaveBeenCalledWith('Operation cancelled.');
      mockExit.mockRestore();
    });

    it('summary step offers custom skills prompt (UX-06)', async () => {
      const { runWalkthrough } = await import('../../src/prompts/walkthrough.js');
      const context = createMockScanContext();
      // First confirm = add custom skills? Yes, then text for name, then confirm = add another? No, then confirm = proceed? Yes
      vi.mocked(p.confirm)
        .mockResolvedValueOnce(true)  // custom skills? yes
        .mockResolvedValueOnce(false) // add another? no
        .mockResolvedValueOnce(true); // proceed? yes
      vi.mocked(p.text).mockResolvedValue('my-custom-skill');

      const result = await runWalkthrough(context);

      expect(result.customSkills).toBeDefined();
      expect(result.customSkills).toContain('my-custom-skill');
    });
  });
});
