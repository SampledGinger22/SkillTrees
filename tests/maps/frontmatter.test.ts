import { describe, it, expect } from 'vitest';
import { buildMapFrontmatter } from '../../src/maps/frontmatter.js';
import type { MapFrontmatter } from '../../src/maps/frontmatter.js';

describe('buildMapFrontmatter', () => {
  it('returns string starting and ending with ---', () => {
    const result = buildMapFrontmatter({
      domain: 'schema',
      triggeredBy: 'task start',
      scannerVersion: '1.0.0',
    });

    const lines = result.split('\n');
    expect(lines[0]).toBe('---');
    expect(lines[lines.length - 1]).toBe('---');
  });

  it('contains all required metadata fields', () => {
    const result = buildMapFrontmatter({
      domain: 'schema',
      triggeredBy: 'manual',
      scannerVersion: '2.0.0',
    });

    expect(result).toContain('refreshed-at:');
    expect(result).toContain('triggered-by:');
    expect(result).toContain('scanner-version:');
    expect(result).toContain('domain:');
  });

  it('has valid ISO 8601 timestamp in refreshed-at', () => {
    const result = buildMapFrontmatter({
      domain: 'workflow',
      triggeredBy: 'auto',
      scannerVersion: '1.0.0',
    });

    const match = result.match(/refreshed-at:\s*"([^"]+)"/);
    expect(match).toBeTruthy();
    const date = new Date(match![1]);
    expect(date.toISOString()).toBe(match![1]);
  });

  it('quotes string values in double quotes', () => {
    const result = buildMapFrontmatter({
      domain: 'dependency',
      triggeredBy: 'cron job',
      scannerVersion: '1.2.3',
    });

    expect(result).toContain('triggered-by: "cron job"');
    expect(result).toContain('scanner-version: "1.2.3"');
  });

  it('leaves domain unquoted', () => {
    const result = buildMapFrontmatter({
      domain: 'purity',
      triggeredBy: 'test',
      scannerVersion: '1.0.0',
    });

    expect(result).toContain('domain: purity');
    expect(result).not.toContain('domain: "purity"');
  });

  it('accepts all valid domain types', () => {
    const domains: MapFrontmatter['domain'][] = ['schema', 'workflow', 'dependency', 'purity'];
    for (const domain of domains) {
      const result = buildMapFrontmatter({
        domain,
        triggeredBy: 'test',
        scannerVersion: '1.0.0',
      });
      expect(result).toContain(`domain: ${domain}`);
    }
  });
});
