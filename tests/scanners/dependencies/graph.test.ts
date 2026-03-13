import { describe, it, expect, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';
import { DependencyGraphScanner } from '../../../src/scanners/dependencies/graph.js';
import { createScanContext } from '../../../src/pipeline/context.js';

describe('DependencyGraphScanner', () => {
  let repoDir: string;

  afterEach(() => {
    if (repoDir) cleanupTempRepo(repoDir);
  });

  it('maps import statements to build a module graph', async () => {
    repoDir = createTempRepo({
      'src/index.ts': `
import { helper } from './utils/helper';
import { db } from './db/client';
`,
      'src/utils/helper.ts': `
export function helper() { return 42; }
`,
      'src/db/client.ts': `
import { helper } from '../utils/helper';
export const db = {};
`,
    });

    const scanner = new DependencyGraphScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    // index.ts imports utils/helper and db/client
    const indexImports = result.data.graph['src/index.ts'];
    expect(indexImports).toBeDefined();
    expect(indexImports.length).toBe(2);

    // db/client.ts imports utils/helper
    const clientImports = result.data.graph['src/db/client.ts'];
    expect(clientImports).toBeDefined();
    expect(clientImports.length).toBe(1);
  });

  it('identifies modules with most importers (high fan-in)', async () => {
    repoDir = createTempRepo({
      'src/shared/utils.ts': 'export const x = 1;',
      'src/a.ts': "import { x } from './shared/utils';",
      'src/b.ts': "import { x } from './shared/utils';",
      'src/c.ts': "import { x } from './shared/utils';",
    });

    const scanner = new DependencyGraphScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.highFanIn.length).toBeGreaterThan(0);
    // shared/utils should be most imported
    expect(result.data.highFanIn[0].file).toContain('utils');
    expect(result.data.highFanIn[0].importers).toBe(3);
  });

  it('detects circular dependency candidates', async () => {
    repoDir = createTempRepo({
      'src/a.ts': "import { b } from './b';",
      'src/b.ts': "import { a } from './a';",
    });

    const scanner = new DependencyGraphScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.potentialCircular.length).toBeGreaterThan(0);
  });

  it('computes transitiveConsumers two levels deep', async () => {
    repoDir = createTempRepo({
      'src/utils.ts': 'export const x = 1;',
      'src/service.ts': "import { x } from './utils';",
      'src/controller.ts': "import { s } from './service';",
      'src/app.ts': "import { c } from './controller';",
    });

    const scanner = new DependencyGraphScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.transitiveConsumers).toBeDefined();
    // utils is imported by service (level 1), controller imports service (level 2)
    const utilsConsumers = result.data.transitiveConsumers!['src/utils.ts'];
    expect(utilsConsumers).toBeDefined();
    expect(utilsConsumers).toContain('src/controller.ts');
  });

  it('computes testCoverage mapping test files to source files', async () => {
    repoDir = createTempRepo({
      'src/utils.ts': 'export const x = 1;',
      'src/service.ts': "import { x } from './utils';",
      'tests/utils.test.ts': "import { x } from '../src/utils';",
    });

    const scanner = new DependencyGraphScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.testCoverage).toBeDefined();
    expect(result.data.testCoverage!['src/utils.ts']).toBe(true);
    expect(result.data.testCoverage!['src/service.ts']).toBe(false);
  });

  it('always applies (appliesTo returns true)', async () => {
    repoDir = createTempRepo({ 'file.txt': 'hi' });
    const scanner = new DependencyGraphScanner();
    expect(await scanner.appliesTo(repoDir)).toBe(true);
  });
});
