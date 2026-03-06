import { describe, it, expect, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';
import { StructureScanner } from '../../../src/scanners/structure/tree.js';
import { createScanContext } from '../../../src/pipeline/context.js';

describe('StructureScanner', () => {
  let repoDir: string;

  afterEach(() => {
    if (repoDir) cleanupTempRepo(repoDir);
  });

  it('produces a tree with src/, tests/, docs/ nodes', async () => {
    repoDir = createTempRepo({
      'src/index.ts': 'export {};',
      'src/utils/helpers.ts': 'export {};',
      'tests/main.test.ts': 'test("x", () => {})',
      'docs/README.md': '# Docs',
    });

    const scanner = new StructureScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const childNames = result.data.tree.children.map((c) => c.name);
    expect(childNames).toContain('src');
    expect(childNames).toContain('tests');
    expect(childNames).toContain('docs');
  });

  it('annotates known directories with semantic purposes', async () => {
    repoDir = createTempRepo({
      'src/components/Button.tsx': 'export {};',
      'src/api/users.ts': 'export {};',
      'tests/auth.test.ts': 'test("x", () => {})',
    });

    const scanner = new StructureScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const testsNode = result.data.tree.children.find((c) => c.name === 'tests');
    expect(testsNode?.annotation.purpose).toBe('Test files');

    const srcNode = result.data.tree.children.find((c) => c.name === 'src');
    const componentsNode = srcNode?.children.find((c) => c.name === 'components');
    expect(componentsNode?.annotation.purpose).toBe('UI components');
  });

  it('skips node_modules, dist, .git directories', async () => {
    repoDir = createTempRepo({
      'src/index.ts': 'export {};',
      'node_modules/pkg/index.js': 'module.exports = {};',
      'dist/bundle.js': 'var a=1;',
      '.git/HEAD': 'ref: refs/heads/main',
    });

    const scanner = new StructureScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const childNames = result.data.tree.children.map((c) => c.name);
    expect(childNames).not.toContain('node_modules');
    expect(childNames).not.toContain('dist');
    expect(childNames).not.toContain('.git');
  });

  it('limits tree depth to 4 levels', async () => {
    repoDir = createTempRepo({
      'a/b/c/d/e/f.txt': 'deep file',
      'a/b/c/d/shallow.txt': 'level 4 file',
    });

    const scanner = new StructureScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    // depth 1: a, depth 2: b, depth 3: c, depth 4: d -- e should not appear
    const a = result.data.tree.children.find((c) => c.name === 'a');
    const b = a?.children.find((c) => c.name === 'b');
    const c = b?.children.find((c) => c.name === 'c');
    const d = c?.children.find((c) => c.name === 'd');
    expect(d).toBeDefined();
    expect(d?.children.length).toBe(0); // e should not be traversed
  });

  it('includes file count and primary extensions per node', async () => {
    repoDir = createTempRepo({
      'src/index.ts': 'export {};',
      'src/app.ts': 'export {};',
      'src/style.css': 'body {}',
    });

    const scanner = new StructureScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const srcNode = result.data.tree.children.find((c) => c.name === 'src');
    expect(srcNode?.fileCount).toBe(3);
    expect(srcNode?.primaryExtensions).toContain('.ts');
  });

  it('always applies (appliesTo returns true)', async () => {
    repoDir = createTempRepo({ 'file.txt': 'hi' });
    const scanner = new StructureScanner();
    expect(await scanner.appliesTo(repoDir)).toBe(true);
  });
});
