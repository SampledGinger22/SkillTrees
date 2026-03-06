import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';
import { PatternScanner } from '../../../src/scanners/patterns/detector.js';
import { createScanContext } from '../../../src/pipeline/context.js';

describe('PatternScanner', () => {
  let scanner: PatternScanner;
  let repoDir: string;

  beforeEach(() => {
    scanner = new PatternScanner();
  });

  afterEach(() => {
    if (repoDir) {
      cleanupTempRepo(repoDir);
    }
  });

  it('has correct name and category', () => {
    expect(scanner.name).toBe('pattern-detector');
    expect(scanner.category).toBe('patterns');
  });

  it('appliesTo always returns true', async () => {
    repoDir = createTempRepo({});
    expect(await scanner.appliesTo(repoDir)).toBe(true);
  });

  it('detects barrel export pattern across files', async () => {
    repoDir = createTempRepo({
      'src/utils/index.ts': `export { foo } from './foo.js';\nexport { bar } from './bar.js';`,
      'src/utils/foo.ts': `export function foo() {}`,
      'src/utils/bar.ts': `export function bar() {}`,
      'src/helpers/index.ts': `export { baz } from './baz.js';`,
      'src/helpers/baz.ts': `export function baz() {}`,
      'src/models/user.ts': `export class User {}`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    const barrelPattern = result.data.patterns.find(
      (p) => p.name === 'barrel-exports',
    );
    expect(barrelPattern).toBeDefined();
  });

  it('detects named vs default export patterns', async () => {
    repoDir = createTempRepo({
      'src/a.ts': `export function foo() {}\nexport function bar() {}`,
      'src/b.ts': `export function baz() {}`,
      'src/c.ts': `export default function qux() {}`,
      'src/d.ts': `export function quux() {}\nexport function corge() {}`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    const exportPattern = result.data.patterns.find(
      (p) => p.name === 'named-exports',
    );
    expect(exportPattern).toBeDefined();
    if (exportPattern) {
      expect(exportPattern.adoptionRate).toBeGreaterThan(50);
    }
  });

  it('detects try-catch error handling pattern', async () => {
    repoDir = createTempRepo({
      'src/a.ts': `export async function fetchData() {\n  try {\n    const res = await fetch('/api');\n    return res.json();\n  } catch (err) {\n    console.error(err);\n  }\n}`,
      'src/b.ts': `export async function saveData() {\n  try {\n    await db.save();\n  } catch (err) {\n    throw err;\n  }\n}`,
      'src/c.ts': `export function compute() { return 1 + 1; }`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    const tryCatchPattern = result.data.patterns.find(
      (p) => p.name === 'try-catch',
    );
    expect(tryCatchPattern).toBeDefined();
  });

  it('classifies patterns using partial analysis thresholds', async () => {
    repoDir = createTempRepo({
      'src/a.ts': `export function foo() {}`,
      'src/b.ts': `export function bar() {}`,
      'src/c.ts': `export default function baz() {}`,
      'src/d.ts': `export function qux() {}`,
      'src/e.ts': `export function quux() {}`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    // Each pattern should have a valid status
    for (const pattern of result.data.patterns) {
      expect(['noise', 'partial', 'adopted']).toContain(pattern.status);
      expect(pattern.adoptionRate).toBeGreaterThanOrEqual(0);
      expect(pattern.adoptionRate).toBeLessThanOrEqual(100);
    }
  });

  it('returns empty patterns for empty repo', async () => {
    repoDir = createTempRepo({});
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.patterns).toEqual([]);
  });
});
