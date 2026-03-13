import { describe, it, expect, vi } from 'vitest';
import { generateAllMaps } from '../../src/maps/generator.js';
import type { PipelineResult } from '../../src/pipeline/context.js';

vi.mock('../../src/maps/frontmatter.js', () => ({
  buildMapFrontmatter: vi.fn((meta: { domain: string }) => `---\ndomain: ${meta.domain}\n---`),
}));

describe('generateAllMaps', () => {
  const schemaResult: PipelineResult = {
    scanner: 'schema-detector',
    category: 'schema',
    data: {
      orm: 'prisma',
      models: [
        {
          name: 'User',
          fields: [{ name: 'id', type: 'Int' }],
          relationships: [],
        },
      ],
    },
    confidence: 'MEDIUM',
    warnings: [],
    errors: [],
  };

  const workflowResult: PipelineResult = {
    scanner: 'workflow-detector',
    category: 'workflows',
    data: {
      frameworkType: 'express',
      routes: [
        { method: 'GET', path: '/users', handler: 'getUsers', file: 'routes.ts' },
      ],
    },
    confidence: 'MEDIUM',
    warnings: [],
    errors: [],
  };

  const depResult: PipelineResult = {
    scanner: 'dependency-graph',
    category: 'dependencies',
    data: {
      graph: {},
      highFanIn: [],
      highFanOut: [],
      potentialCircular: [],
    },
    confidence: 'MEDIUM',
    warnings: [],
    errors: [],
  };

  const purityResult: PipelineResult = {
    scanner: 'purity-classifier',
    category: 'dependencies',
    data: {
      modules: [],
      summary: { pure: 0, effectful: 0, percentage: 0 },
    },
    confidence: 'MEDIUM',
    warnings: [],
    errors: [],
  };

  it('produces 4 map files when all scanner results present', () => {
    const maps = generateAllMaps(
      [schemaResult, workflowResult, depResult, purityResult],
      'manual',
      [],
    );
    expect(maps).toHaveLength(4);
    const paths = maps.map((m) => m.path);
    expect(paths).toContain('.claude/maps/schema-map.md');
    expect(paths).toContain('.claude/maps/workflow-map.md');
    expect(paths).toContain('.claude/maps/dependency-map.md');
    expect(paths).toContain('.claude/maps/purity-map.md');
  });

  it('each map file has non-empty content', () => {
    const maps = generateAllMaps(
      [schemaResult, workflowResult, depResult, purityResult],
      'manual',
      [],
    );
    for (const map of maps) {
      expect(map.content.length).toBeGreaterThan(0);
    }
  });

  it('skips schema map when schema scanner result is missing', () => {
    const maps = generateAllMaps(
      [workflowResult, depResult, purityResult],
      'manual',
      [],
    );
    const paths = maps.map((m) => m.path);
    expect(paths).not.toContain('.claude/maps/schema-map.md');
    expect(paths).toContain('.claude/maps/workflow-map.md');
  });

  it('skips workflow map when workflow result is missing', () => {
    const maps = generateAllMaps(
      [schemaResult, depResult, purityResult],
      'manual',
      [],
    );
    const paths = maps.map((m) => m.path);
    expect(paths).not.toContain('.claude/maps/workflow-map.md');
    expect(paths).toContain('.claude/maps/schema-map.md');
  });

  it('produces empty array when no results provided', () => {
    const maps = generateAllMaps([], 'manual', []);
    expect(maps).toHaveLength(0);
  });

  it('passes adoptedPatterns to renderers for drift detection', () => {
    const maps = generateAllMaps(
      [depResult],
      'manual',
      ['max-fan-out:5'],
    );
    // Since depResult has empty highFanOut, no drift should appear
    expect(maps).toHaveLength(1);
    expect(maps[0].content).not.toContain('## Drift');
  });
});
