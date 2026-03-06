import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';
import { CodeConventionScanner } from '../../../src/scanners/conventions/code.js';
import { createScanContext } from '../../../src/pipeline/context.js';

describe('CodeConventionScanner', () => {
  let scanner: CodeConventionScanner;
  let repoDir: string;

  beforeEach(() => {
    scanner = new CodeConventionScanner();
  });

  afterEach(() => {
    if (repoDir) {
      cleanupTempRepo(repoDir);
    }
  });

  it('has correct name and category', () => {
    expect(scanner.name).toBe('code-conventions');
    expect(scanner.category).toBe('code-conventions');
  });

  it('appliesTo always returns true', async () => {
    repoDir = createTempRepo({});
    expect(await scanner.appliesTo(repoDir)).toBe(true);
  });

  it('detects camelCase naming with HIGH confidence', async () => {
    repoDir = createTempRepo({
      'src/utils.ts': `
export function getUserName() { return 'test'; }
export function getEmailAddress() { return 'test@test.com'; }
export const defaultTimeout = 5000;
export function calculateTotalPrice() { return 0; }
`,
      'src/helpers.ts': `
export function formatDate() { return ''; }
export function parseInput() { return ''; }
export const maxRetries = 3;
`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.naming.value).toBe('camelCase');
    expect(result.data.naming.confidence).toBe('HIGH');
  });

  it('detects 2-space indentation', async () => {
    const twoSpaceContent = [
      'function test() {',
      '  const x = 1;',
      '  if (x) {',
      '    return x;',
      '  }',
      '}',
    ].join('\n');
    repoDir = createTempRepo({
      'src/a.ts': twoSpaceContent,
      'src/b.ts': twoSpaceContent,
      'src/c.ts': twoSpaceContent,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.indentation.value).toBe('2-space');
  });

  it('detects single quote style', async () => {
    repoDir = createTempRepo({
      'src/a.ts': `const a = 'hello';\nconst b = 'world';\nconst c = 'foo';`,
      'src/b.ts': `const x = 'bar';\nconst y = 'baz';`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.quotes.value).toBe('single');
  });

  it('detects barrel exports pattern', async () => {
    repoDir = createTempRepo({
      'src/utils/index.ts': `export { getUserName } from './user.js';\nexport { formatDate } from './date.js';`,
      'src/utils/user.ts': `export function getUserName() { return ''; }`,
      'src/utils/date.ts': `export function formatDate() { return ''; }`,
      'src/helpers/index.ts': `export { parseInput } from './parser.js';`,
      'src/helpers/parser.ts': `export function parseInput() { return ''; }`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.importPatterns.barrelExports).toBe(true);
  });

  it('detects mixed import styles as partial pattern', async () => {
    repoDir = createTempRepo({
      'src/a.ts': `import { foo } from '@/utils/foo';\nimport { bar } from '@/utils/bar';`,
      'src/b.ts': `import { baz } from '@/helpers/baz';`,
      'src/c.ts': `import { qux } from '../../utils/qux';`,
      'src/d.ts': `import { quux } from '../helpers/quux';`,
      'src/e.ts': `import { corge } from './local';`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.importPatterns.pathAliases).toBeDefined();
    expect(result.data.importPatterns.pathAliases!.adoptionRate).toBeGreaterThanOrEqual(40);
    expect(result.data.importPatterns.pathAliases!.adoptionRate).toBeLessThanOrEqual(80);
  });

  it('checks .editorconfig first for formatting conventions', async () => {
    repoDir = createTempRepo({
      '.editorconfig': `[*]\nindent_style = tab\nindent_size = 4\n`,
      'src/a.ts': `const x = 1;\n  const y = 2;\n`,
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.indentation.value).toBe('tabs');
    expect(result.data.indentation.confidence).toBe('HIGH');
    expect(result.data.configFilesUsed).toContain('.editorconfig');
  });

  it('samples max 50 files for analysis', async () => {
    // Create 60 files
    const files: Record<string, string> = {};
    for (let i = 0; i < 60; i++) {
      files[`src/file${i}.ts`] = `export const val${i} = ${i};`;
    }
    repoDir = createTempRepo(files);
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    // Should complete successfully despite 60 files (samples only 50)
    expect(result.data.filesAnalyzed).toBeLessThanOrEqual(50);
  });
});
