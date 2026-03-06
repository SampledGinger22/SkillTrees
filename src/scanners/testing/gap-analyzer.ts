import { basename, dirname, join } from 'node:path';
import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { Scanner, ScanResult } from '../types.js';
import { discoverFiles } from '../../shared/fs.js';

export interface TestGapResult {
  sourceFiles: number;
  testedFiles: number;
  untestedFiles: string[];
  coveragePercentage: number;
  testNamingConvention: string;
}

const SOURCE_PATTERNS = [
  'src/**/*.ts',
  'src/**/*.js',
  'src/**/*.tsx',
  'src/**/*.jsx',
  'src/**/*.py',
  'src/**/*.rs',
  'lib/**/*.ts',
  'lib/**/*.js',
  'lib/**/*.rb',
  'app/**/*.ts',
  'app/**/*.js',
];

const TEST_PATTERNS = [
  '**/*.test.ts',
  '**/*.test.js',
  '**/*.test.tsx',
  '**/*.test.jsx',
  '**/*.spec.ts',
  '**/*.spec.js',
  '**/*.spec.tsx',
  '**/*.spec.jsx',
  '**/__tests__/**/*.ts',
  '**/__tests__/**/*.js',
  '**/__tests__/**/*.tsx',
  '**/__tests__/**/*.jsx',
  '**/test_*.py',
  '**/*_test.py',
  '**/tests/test_*.py',
  '**/*_test.rs',
  '**/tests/*.rs',
  'tests/**/*.ts',
  'tests/**/*.js',
  'test/**/*.ts',
  'test/**/*.js',
];

export class TestGapScanner implements Scanner<TestGapResult> {
  name = 'test-gap-analyzer';
  category: ScanCategory = 'testing';

  async appliesTo(repoRoot: string): Promise<boolean> {
    const testFiles = await discoverFiles(repoRoot, TEST_PATTERNS);
    return testFiles.length > 0;
  }

  async scan(repoRoot: string, _context: ScanContext): Promise<ScanResult<TestGapResult>> {
    const warnings: string[] = [];

    // Discover source files (excluding test files, index files, and type-only files)
    const allSourceFiles = await discoverFiles(repoRoot, SOURCE_PATTERNS);
    const sourceFiles = allSourceFiles.filter((f) => {
      const base = basename(f);
      return (
        !base.includes('.test.') &&
        !base.includes('.spec.') &&
        !f.includes('__tests__')
      );
    });

    // Discover test files
    const testFiles = await discoverFiles(repoRoot, TEST_PATTERNS);

    // Determine dominant naming convention
    const testConv = detectNamingConvention(testFiles);

    // Build a set of source file basenames that have tests
    const testedBaseNames = new Set<string>();
    for (const testFile of testFiles) {
      const sourceBaseName = extractSourceNameFromTest(testFile);
      if (sourceBaseName) {
        testedBaseNames.add(sourceBaseName);
      }
    }

    const untestedFiles: string[] = [];
    for (const sourceFile of sourceFiles) {
      const base = extractBaseName(sourceFile);
      if (!testedBaseNames.has(base)) {
        untestedFiles.push(sourceFile);
      }
    }

    const testedCount = sourceFiles.length - untestedFiles.length;
    const coveragePercentage =
      sourceFiles.length > 0
        ? Math.round((testedCount / sourceFiles.length) * 100)
        : 0;

    const confidence: Confidence =
      sourceFiles.length > 0 && testFiles.length > 0 ? 'HIGH' : 'MEDIUM';

    return {
      data: {
        sourceFiles: sourceFiles.length,
        testedFiles: testedCount,
        untestedFiles,
        coveragePercentage,
        testNamingConvention: testConv,
      },
      confidence,
      warnings,
      errors: [],
    };
  }
}

function extractBaseName(filePath: string): string {
  const base = basename(filePath);
  // Remove extension(s): foo.ts -> foo, foo.test.ts -> foo
  return base.replace(/\.(test|spec)\.[^.]+$/, '').replace(/\.[^.]+$/, '');
}

function extractSourceNameFromTest(testFile: string): string | null {
  const base = basename(testFile);

  // Handle __tests__/foo.ts -> foo
  if (testFile.includes('__tests__')) {
    return base.replace(/\.[^.]+$/, '');
  }

  // Handle foo.test.ts, foo.spec.ts -> foo
  const match = base.match(/^(.+)\.(test|spec)\.[^.]+$/);
  if (match) return match[1];

  // Handle test_foo.py -> foo
  const pyMatch = base.match(/^test_(.+)\.[^.]+$/);
  if (pyMatch) return pyMatch[1];

  // Handle foo_test.py, foo_test.rs -> foo
  const suffixMatch = base.match(/^(.+)_test\.[^.]+$/);
  if (suffixMatch) return suffixMatch[1];

  return null;
}

function detectNamingConvention(testFiles: string[]): string {
  let dotTest = 0;
  let dotSpec = 0;
  let underscoreTest = 0;
  let testsDir = 0;

  for (const f of testFiles) {
    if (f.includes('.test.')) dotTest++;
    else if (f.includes('.spec.')) dotSpec++;
    else if (f.includes('_test.') || f.includes('test_')) underscoreTest++;
    else if (f.includes('__tests__')) testsDir++;
  }

  const max = Math.max(dotTest, dotSpec, underscoreTest, testsDir);
  if (max === 0) return 'unknown';
  if (max === dotTest) return '*.test.*';
  if (max === dotSpec) return '*.spec.*';
  if (max === underscoreTest) return '*_test.* / test_*';
  return '__tests__/*';
}
