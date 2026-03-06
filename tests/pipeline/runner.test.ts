import { describe, it, expect } from 'vitest';
import { ScannerRegistry } from '../../src/scanners/registry.js';
import { runPipeline } from '../../src/pipeline/runner.js';
import { createScanContext } from '../../src/pipeline/context.js';
import type { Scanner, ScanResult } from '../../src/scanners/types.js';

function createMockScanner(
  name: string,
  options: {
    applies?: boolean;
    throws?: boolean;
    result?: string;
  } = {},
): Scanner<string> {
  const { applies = true, throws = false, result = `${name}-data` } = options;
  return {
    name,
    category: 'stack',
    appliesTo: async () => applies,
    scan: async (): Promise<ScanResult<string>> => {
      if (throws) {
        throw new Error(`${name} failed`);
      }
      return {
        data: result,
        confidence: 'HIGH',
        warnings: [],
        errors: [],
      };
    },
  };
}

describe('runPipeline', () => {
  it('executes applicable scanners and collects results into ScanContext', async () => {
    const registry = new ScannerRegistry();
    registry.register(createMockScanner('stack-scanner'));
    const context = createScanContext('/tmp/test', {});

    const result = await runPipeline(registry, context);

    expect(result.results.length).toBeGreaterThan(0);
    expect(result.results[0]!.scanner).toBe('stack-scanner');
    expect(result.results[0]!.data).toBe('stack-scanner-data');
  });

  it('catches scanner errors, adds warnings, continues with remaining scanners', async () => {
    const registry = new ScannerRegistry();
    registry.register(createMockScanner('failing', { throws: true }));
    registry.register(createMockScanner('succeeding'));
    const context = createScanContext('/tmp/test', {});

    const result = await runPipeline(registry, context);

    // Should have warning from failing scanner
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings.some((w) => w.scanner === 'failing')).toBe(true);

    // Should still have result from succeeding scanner
    expect(result.results.some((r) => r.scanner === 'succeeding')).toBe(true);
  });

  it('skips scanners where appliesTo() returns false', async () => {
    const registry = new ScannerRegistry();
    registry.register(
      createMockScanner('skipped', { applies: false }),
    );
    registry.register(createMockScanner('included'));
    const context = createScanContext('/tmp/test', {});

    const result = await runPipeline(registry, context);

    expect(result.results).toHaveLength(1);
    expect(result.results[0]!.scanner).toBe('included');
  });

  it('createScanContext initializes with repo root and defaults', () => {
    const context = createScanContext('/my/repo', { dryRun: true });

    expect(context.repoRoot).toBe('/my/repo');
    expect(context.dryRun).toBe(true);
    expect(context.warnings).toEqual([]);
    expect(context.results).toEqual([]);
    expect(context.userOverrides).toEqual({});
  });
});
