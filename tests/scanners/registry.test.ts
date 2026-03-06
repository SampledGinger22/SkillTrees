import { describe, it, expect } from 'vitest';
import { ScannerRegistry } from '../../src/scanners/registry.js';
import type { Scanner, ScanResult } from '../../src/scanners/types.js';
import type { ScanContext } from '../../src/pipeline/context.js';

function createMockScanner(
  name: string,
  applies: boolean = true,
): Scanner<string> {
  return {
    name,
    category: 'stack',
    appliesTo: async () => applies,
    scan: async (): Promise<ScanResult<string>> => ({
      data: `${name}-result`,
      confidence: 'HIGH',
      warnings: [],
      errors: [],
    }),
  };
}

describe('ScannerRegistry', () => {
  it('register() adds a scanner and getAll() returns it', () => {
    const registry = new ScannerRegistry();
    const scanner = createMockScanner('test-scanner');

    registry.register(scanner);

    expect(registry.getAll()).toHaveLength(1);
    expect(registry.getAll()[0]!.name).toBe('test-scanner');
  });

  it('getApplicable() returns only scanners where appliesTo() returns true', async () => {
    const registry = new ScannerRegistry();
    registry.register(createMockScanner('applies', true));
    registry.register(createMockScanner('does-not-apply', false));

    const applicable = await registry.getApplicable('/tmp/test');

    expect(applicable).toHaveLength(1);
    expect(applicable[0]!.name).toBe('applies');
  });

  it('register() with duplicate name throws error', () => {
    const registry = new ScannerRegistry();
    registry.register(createMockScanner('dup'));

    expect(() => registry.register(createMockScanner('dup'))).toThrow(
      /already registered/i,
    );
  });

  it('getByCategory() returns scanners filtered by category', () => {
    const registry = new ScannerRegistry();
    const stackScanner = createMockScanner('stack-scanner');
    const gitScanner: Scanner<string> = {
      ...createMockScanner('git-scanner'),
      category: 'git-conventions',
    };

    registry.register(stackScanner);
    registry.register(gitScanner);

    expect(registry.getByCategory('stack')).toHaveLength(1);
    expect(registry.getByCategory('git-conventions')).toHaveLength(1);
    expect(registry.getByCategory('patterns')).toHaveLength(0);
  });
});
