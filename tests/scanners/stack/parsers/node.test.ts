import { describe, it, expect } from 'vitest';
import { parse } from '../../../../src/scanners/stack/parsers/node.js';

describe('node parser', () => {
  it('extracts full package.json fields', () => {
    const content = JSON.stringify({
      dependencies: { express: '^4.0.0' },
      devDependencies: { vitest: '^3.0.0' },
      scripts: { test: 'vitest' },
      engines: { node: '>=20' },
      type: 'module',
      bin: { cli: './dist/cli.js' },
      workspaces: ['packages/*'],
    });
    const result = parse('package.json', content);
    expect(result.dependencies).toEqual({ express: '^4.0.0' });
    expect(result.devDependencies).toEqual({ vitest: '^3.0.0' });
    expect(result.scripts).toEqual({ test: 'vitest' });
    expect(result.engines).toEqual({ node: '>=20' });
    expect(result.type).toBe('module');
    expect(result.bin).toEqual({ cli: './dist/cli.js' });
    expect(result.workspaces).toEqual(['packages/*']);
  });

  it('handles minimal empty package.json', () => {
    const result = parse('package.json', '{}');
    expect(result.dependencies).toEqual({});
    expect(result.devDependencies).toEqual({});
    expect(result.scripts).toEqual({});
    expect(result.engines).toEqual({});
    expect(result.type).toBeUndefined();
    expect(result.bin).toBeUndefined();
    expect(result.workspaces).toBeUndefined();
  });

  it('handles bin as string', () => {
    const content = JSON.stringify({ bin: './cli.js' });
    const result = parse('package.json', content);
    expect(result.bin).toBe('./cli.js');
  });

  it('handles workspaces array', () => {
    const content = JSON.stringify({ workspaces: ['apps/*', 'libs/*'] });
    const result = parse('package.json', content);
    expect(result.workspaces).toEqual(['apps/*', 'libs/*']);
  });
});
