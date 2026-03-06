import { describe, it, expect, afterEach } from 'vitest';
import { TestGapScanner } from '../../../src/scanners/testing/gap-analyzer.js';
import { createScanContext } from '../../../src/pipeline/context.js';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';

describe('TestGapScanner', () => {
  const scanner = new TestGapScanner();
  let tempDir: string;

  afterEach(() => {
    if (tempDir) cleanupTempRepo(tempDir);
  });

  it('identifies source files with no matching test file', async () => {
    tempDir = createTempRepo({
      'src/foo.ts': 'export function foo() {}',
      'src/bar.ts': 'export function bar() {}',
      'src/baz.ts': 'export function baz() {}',
      'tests/foo.test.ts': 'import { foo } from "../src/foo";',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.untestedFiles).toContain('src/bar.ts');
    expect(result.data.untestedFiles).toContain('src/baz.ts');
    expect(result.data.untestedFiles).not.toContain('src/foo.ts');
  });

  it('recognizes multiple test naming conventions (.test.ts, .spec.ts, __tests__)', async () => {
    tempDir = createTempRepo({
      'src/alpha.ts': 'export const a = 1;',
      'src/beta.ts': 'export const b = 2;',
      'src/gamma.ts': 'export const c = 3;',
      'src/alpha.test.ts': 'test("alpha", () => {});',
      'src/__tests__/beta.ts': 'test("beta", () => {});',
      'src/gamma.spec.ts': 'test("gamma", () => {});',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    // All 3 source files should have matching tests
    expect(result.data.testedFiles).toBe(3);
    expect(result.data.untestedFiles).toHaveLength(0);
  });

  it('reports correct coverage percentage', async () => {
    tempDir = createTempRepo({
      'src/a.ts': 'export const a = 1;',
      'src/b.ts': 'export const b = 2;',
      'src/c.ts': 'export const c = 3;',
      'src/d.ts': 'export const d = 4;',
      'tests/a.test.ts': 'test("a", () => {});',
      'tests/b.test.ts': 'test("b", () => {});',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.sourceFiles).toBe(4);
    expect(result.data.testedFiles).toBe(2);
    expect(result.data.coveragePercentage).toBe(50);
  });

  it('appliesTo returns true when test files exist', async () => {
    tempDir = createTempRepo({
      'src/app.ts': 'export const app = {};',
      'tests/app.test.ts': 'test("app", () => {});',
    });
    expect(await scanner.appliesTo(tempDir)).toBe(true);
  });

  it('appliesTo returns false when no tests exist', async () => {
    tempDir = createTempRepo({
      'src/app.ts': 'export const app = {};',
    });
    expect(await scanner.appliesTo(tempDir)).toBe(false);
  });
});
