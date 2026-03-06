import { describe, it, expect, afterEach } from 'vitest';
import { PresetScanner } from '../../../src/scanners/presets/registry.js';
import { createScanContext } from '../../../src/pipeline/context.js';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';

describe('PresetScanner', () => {
  const scanner = new PresetScanner();
  let tempDir: string;

  afterEach(() => {
    if (tempDir) cleanupTempRepo(tempDir);
  });

  it('classifies a Next.js project as ui-app', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        dependencies: { next: '^14.0.0', react: '^18.0.0' },
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.projectType).toBe('ui-app');
    expect(result.confidence).toBe('HIGH');
  });

  it('classifies an Express project as api', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        dependencies: { express: '^4.18.0' },
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.projectType).toBe('api');
    expect(result.confidence).toBe('HIGH');
  });

  it('classifies a project with bin field as cli', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        bin: { mycli: './dist/cli.js' },
        dependencies: { commander: '^12.0.0' },
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.projectType).toBe('cli');
    expect(result.confidence).toBe('HIGH');
  });

  it('returns unknown with MEDIUM confidence for unclassifiable repos', async () => {
    tempDir = createTempRepo({
      'readme.txt': 'Just some notes',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.projectType).toBe('unknown');
    expect(result.confidence).toBe('MEDIUM');
  });

  it('classifies monorepo with workspaces field', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        workspaces: ['packages/*'],
        dependencies: {},
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.projectType).toBe('monorepo');
  });

  it('returns emphasis weights for the project type', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        dependencies: { express: '^4.18.0' },
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.emphasis).toBeDefined();
    expect(typeof result.data.emphasis['security']).toBe('number');
  });
});
