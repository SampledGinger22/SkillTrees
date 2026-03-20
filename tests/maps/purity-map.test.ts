import { describe, it, expect, vi } from 'vitest';
import { renderPurityMap } from '../../src/maps/purity-map.js';
import type { PurityResult } from '../../src/scanners/purity/classifier.js';

vi.mock('../../src/maps/frontmatter.js', () => ({
  buildMapFrontmatter: vi.fn(() => '---\ndomain: purity\n---'),
}));

describe('renderPurityMap', () => {
  const baseResult: PurityResult = {
    modules: [
      { file: 'src/utils.ts', classification: 'pure', reasons: [] },
      {
        file: 'src/db.ts',
        classification: 'effectful',
        reasons: ['Prisma ORM client'],
        effectCategories: ['database'],
      },
      {
        file: 'src/api.ts',
        classification: 'effectful',
        reasons: ['Axios HTTP client', 'Environment variable access'],
        effectCategories: ['network', 'state-mutation'],
      },
      {
        file: 'src/logger.ts',
        classification: 'effectful',
        reasons: ['File system I/O (fs)'],
        effectCategories: ['io'],
      },
    ],
    summary: { pure: 1, effectful: 3, percentage: 25 },
    boundaries: [{ pureModule: 'src/utils.ts', effectfulImport: 'src/db.ts' }],
  };

  it('starts with frontmatter and # Purity Map heading', () => {
    const output = renderPurityMap(baseResult, 'task start', []);
    expect(output).toContain('---\ndomain: purity\n---');
    expect(output).toContain('# Purity Map');
  });

  it('renders summary stats', () => {
    const output = renderPurityMap(baseResult, 'task start', []);
    expect(output).toContain('1');
    expect(output).toContain('3');
    expect(output).toContain('25%');
  });

  it('renders effectful modules grouped by effect category', () => {
    const output = renderPurityMap(baseResult, 'task start', []);
    expect(output).toContain('database');
    expect(output).toContain('src/db.ts');
    expect(output).toContain('network');
    expect(output).toContain('src/api.ts');
    expect(output).toContain('io');
    expect(output).toContain('src/logger.ts');
  });

  it('renders boundary crossings section', () => {
    const output = renderPurityMap(baseResult, 'task start', []);
    expect(output).toContain('src/utils.ts');
    expect(output).toContain('src/db.ts');
    expect(output).toMatch(/boundar/i);
  });

  it('includes drift section when purity below baseline', () => {
    const output = renderPurityMap(baseResult, 'task start', ['purity-baseline:50']);
    expect(output).toContain('## Drift');
    expect(output).toContain('25%');
  });

  it('omits drift section when purity meets baseline', () => {
    const output = renderPurityMap(baseResult, 'task start', ['purity-baseline:20']);
    expect(output).not.toContain('## Drift');
  });

  it('handles result with no boundaries gracefully', () => {
    const noBoundaries: PurityResult = {
      modules: [{ file: 'src/pure.ts', classification: 'pure', reasons: [] }],
      summary: { pure: 1, effectful: 0, percentage: 100 },
    };
    const output = renderPurityMap(noBoundaries, 'manual', []);
    expect(output).toContain('# Purity Map');
    expect(output).not.toContain('undefined');
  });

  it('handles empty modules gracefully', () => {
    const empty: PurityResult = {
      modules: [],
      summary: { pure: 0, effectful: 0, percentage: 0 },
    };
    const output = renderPurityMap(empty, 'manual', []);
    expect(output).toContain('# Purity Map');
  });
});
