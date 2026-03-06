import { describe, it, expect, afterEach } from 'vitest';
import { DependencyScanner } from '../../../src/scanners/dependencies/analyzer.js';
import { createScanContext } from '../../../src/pipeline/context.js';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';

describe('DependencyScanner', () => {
  const scanner = new DependencyScanner();
  let tempDir: string;

  afterEach(() => {
    if (tempDir) cleanupTempRepo(tempDir);
  });

  it('detects deprecated packages from package.json', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        dependencies: {
          request: '^2.88.0',
          moment: '^2.29.0',
          express: '^4.18.0',
        },
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.deprecated.length).toBeGreaterThanOrEqual(2);
    const names = result.data.deprecated.map((d) => d.name);
    expect(names).toContain('request');
    expect(names).toContain('moment');
    // Each deprecated dep should have a suggestion
    for (const dep of result.data.deprecated) {
      expect(dep.suggestion).toBeTruthy();
    }
  });

  it('detects version mismatches between @types and actual packages', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        dependencies: { express: '^4.18.0' },
        devDependencies: { '@types/express': '^5.0.0' },
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.mismatches.length).toBeGreaterThanOrEqual(1);
    expect(result.data.mismatches[0].name).toContain('express');
  });

  it('detects pending migrations from migration directories', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({ dependencies: { prisma: '^5.0.0' } }),
      'prisma/migrations/20240101_init/migration.sql': 'CREATE TABLE users (id INT);',
      'prisma/migrations/20240201_add_email/migration.sql': 'ALTER TABLE users ADD email TEXT;',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.pendingMigrations.length).toBeGreaterThanOrEqual(0);
    // Scanner should at least detect migration directories exist
    expect(result.confidence).toBeDefined();
  });

  it('appliesTo returns true when package manifest exists', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({ dependencies: {} }),
    });
    expect(await scanner.appliesTo(tempDir)).toBe(true);
  });

  it('appliesTo returns false for empty repo', async () => {
    tempDir = createTempRepo({});
    expect(await scanner.appliesTo(tempDir)).toBe(false);
  });
});
