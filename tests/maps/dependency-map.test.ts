import { describe, it, expect, vi } from 'vitest';
import { renderDependencyMap } from '../../src/maps/dependency-map.js';
import type { DependencyGraphResult } from '../../src/scanners/dependencies/graph.js';

vi.mock('../../src/maps/frontmatter.js', () => ({
  buildMapFrontmatter: vi.fn(() => '---\ndomain: dependency\n---'),
}));

describe('renderDependencyMap', () => {
  const baseResult: DependencyGraphResult = {
    graph: {
      'src/utils.ts': ['src/types.ts'],
      'src/app.ts': ['src/utils.ts', 'src/types.ts', 'src/db.ts'],
    },
    highFanIn: [
      { file: 'src/types.ts', importers: 8 },
      { file: 'src/utils.ts', importers: 5 },
    ],
    highFanOut: [
      { file: 'src/app.ts', imports: 12 },
      { file: 'src/server.ts', imports: 4 },
    ],
    potentialCircular: [['src/a.ts', 'src/b.ts']],
    transitiveConsumers: {
      'src/types.ts': ['src/app.ts', 'src/server.ts'],
    },
    testCoverage: {
      'src/utils.ts': true,
      'src/app.ts': false,
      'src/types.ts': true,
    },
  };

  it('starts with frontmatter and # Dependency Map heading', () => {
    const output = renderDependencyMap(baseResult, 'manual', []);
    expect(output).toContain('---\ndomain: dependency\n---');
    expect(output).toContain('# Dependency Map');
  });

  it('renders high fan-in table', () => {
    const output = renderDependencyMap(baseResult, 'manual', []);
    expect(output).toContain('src/types.ts');
    expect(output).toContain('8');
  });

  it('renders high fan-out table', () => {
    const output = renderDependencyMap(baseResult, 'manual', []);
    expect(output).toContain('src/app.ts');
    expect(output).toContain('12');
  });

  it('renders transitive consumers when available', () => {
    const output = renderDependencyMap(baseResult, 'manual', []);
    expect(output).toContain('src/types.ts');
    expect(output).toContain('src/server.ts');
  });

  it('renders circular dependency warnings', () => {
    const output = renderDependencyMap(baseResult, 'manual', []);
    expect(output).toContain('src/a.ts');
    expect(output).toContain('src/b.ts');
  });

  it('renders test coverage section listing untested files', () => {
    const output = renderDependencyMap(baseResult, 'manual', []);
    expect(output).toContain('src/app.ts');
    // Should indicate it's untested
    expect(output).toMatch(/untested|no test/i);
  });

  it('cross-links to purity-map.md', () => {
    const output = renderDependencyMap(baseResult, 'manual', []);
    expect(output).toContain('purity-map.md');
  });

  it('includes drift section when high fan-out exceeds threshold', () => {
    const output = renderDependencyMap(baseResult, 'manual', ['max-fan-out:10']);
    expect(output).toContain('## Drift');
    expect(output).toContain('src/app.ts');
  });

  it('omits drift section when no drift detected', () => {
    const output = renderDependencyMap(baseResult, 'manual', ['max-fan-out:20']);
    expect(output).not.toContain('## Drift');
  });

  it('handles missing optional fields gracefully', () => {
    const minimalResult: DependencyGraphResult = {
      graph: {},
      highFanIn: [],
      highFanOut: [],
      potentialCircular: [],
    };
    const output = renderDependencyMap(minimalResult, 'manual', []);
    expect(output).toContain('# Dependency Map');
    expect(output).not.toContain('undefined');
  });
});
