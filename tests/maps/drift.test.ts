import { describe, it, expect } from 'vitest';
import {
  detectSchemaDrift,
  detectWorkflowDrift,
  detectDependencyDrift,
  detectPurityDrift,
} from '../../src/maps/drift.js';
import type { SchemaResult } from '../../src/scanners/schema/detector.js';
import type { WorkflowResult } from '../../src/scanners/workflows/detector.js';
import type { DependencyGraphResult } from '../../src/scanners/dependencies/graph.js';
import type { PurityResult } from '../../src/scanners/purity/classifier.js';

describe('detectSchemaDrift', () => {
  it('returns empty array when no drift detected', () => {
    const result: SchemaResult = {
      orm: 'prisma',
      models: [
        {
          name: 'User',
          fields: [
            { name: 'firstName', type: 'String' },
            { name: 'lastName', type: 'String' },
          ],
          relationships: [],
        },
      ],
    };
    const drift = detectSchemaDrift(result, ['naming:camelCase']);
    expect(drift).toEqual([]);
  });

  it('detects snake_case fields when camelCase naming is adopted', () => {
    const result: SchemaResult = {
      orm: 'prisma',
      models: [
        {
          name: 'User',
          fields: [
            { name: 'first_name', type: 'String' },
            { name: 'lastName', type: 'String' },
          ],
          relationships: [],
        },
      ],
    };
    const drift = detectSchemaDrift(result, ['naming:camelCase']);
    expect(drift.length).toBeGreaterThan(0);
    expect(drift[0]).toContain('first_name');
  });

  it('detects camelCase fields when snake_case naming is adopted', () => {
    const result: SchemaResult = {
      orm: 'django',
      models: [
        {
          name: 'Order',
          fields: [
            { name: 'order_date', type: 'DateField' },
            { name: 'totalAmount', type: 'DecimalField' },
          ],
          relationships: [],
        },
      ],
    };
    const drift = detectSchemaDrift(result, ['naming:snake_case']);
    expect(drift.length).toBeGreaterThan(0);
    expect(drift[0]).toContain('totalAmount');
  });

  it('returns empty when no naming pattern is adopted', () => {
    const result: SchemaResult = {
      orm: 'prisma',
      models: [
        {
          name: 'User',
          fields: [
            { name: 'first_name', type: 'String' },
            { name: 'lastName', type: 'String' },
          ],
          relationships: [],
        },
      ],
    };
    const drift = detectSchemaDrift(result, []);
    expect(drift).toEqual([]);
  });
});

describe('detectWorkflowDrift', () => {
  it('returns empty when all routes have auth and auth pattern adopted', () => {
    const result: WorkflowResult = {
      frameworkType: 'express',
      routes: [
        {
          method: 'GET',
          path: '/users',
          handler: 'getUsers',
          file: 'routes.ts',
          hasAuth: true,
          middleware: ['authGuard'],
        },
      ],
    };
    const drift = detectWorkflowDrift(result, ['middleware:auth']);
    expect(drift).toEqual([]);
  });

  it('detects routes without auth when auth pattern adopted', () => {
    const result: WorkflowResult = {
      frameworkType: 'express',
      routes: [
        {
          method: 'GET',
          path: '/users',
          handler: 'getUsers',
          file: 'routes.ts',
          hasAuth: true,
          middleware: ['authGuard'],
        },
        {
          method: 'POST',
          path: '/public',
          handler: 'createPublic',
          file: 'routes.ts',
          hasAuth: false,
          middleware: [],
        },
      ],
    };
    const drift = detectWorkflowDrift(result, ['middleware:auth']);
    expect(drift.length).toBeGreaterThan(0);
    expect(drift[0]).toContain('POST /public');
  });

  it('returns empty when auth pattern not adopted', () => {
    const result: WorkflowResult = {
      frameworkType: 'express',
      routes: [{ method: 'POST', path: '/public', handler: 'createPublic', file: 'routes.ts' }],
    };
    const drift = detectWorkflowDrift(result, []);
    expect(drift).toEqual([]);
  });
});

describe('detectDependencyDrift', () => {
  it('returns empty when no high fan-out modules exceed threshold', () => {
    const result: DependencyGraphResult = {
      graph: {},
      highFanIn: [],
      highFanOut: [{ file: 'src/utils.ts', imports: 5 }],
      potentialCircular: [],
    };
    const drift = detectDependencyDrift(result, ['max-fan-out:10']);
    expect(drift).toEqual([]);
  });

  it('detects modules exceeding fan-out threshold', () => {
    const result: DependencyGraphResult = {
      graph: {},
      highFanIn: [],
      highFanOut: [
        { file: 'src/god-module.ts', imports: 15 },
        { file: 'src/small.ts', imports: 3 },
      ],
      potentialCircular: [],
    };
    const drift = detectDependencyDrift(result, ['max-fan-out:10']);
    expect(drift.length).toBe(1);
    expect(drift[0]).toContain('god-module.ts');
  });

  it('uses default threshold of 10 when no pattern specifies', () => {
    const result: DependencyGraphResult = {
      graph: {},
      highFanIn: [],
      highFanOut: [{ file: 'src/big.ts', imports: 12 }],
      potentialCircular: [],
    };
    const drift = detectDependencyDrift(result, []);
    expect(drift.length).toBe(1);
    expect(drift[0]).toContain('big.ts');
  });
});

describe('detectPurityDrift', () => {
  it('returns empty when effectful percentage is below baseline', () => {
    const result: PurityResult = {
      modules: [],
      summary: { pure: 80, effectful: 20, percentage: 80 },
    };
    const drift = detectPurityDrift(result, ['purity-baseline:70']);
    expect(drift).toEqual([]);
  });

  it('detects when purity drops below baseline', () => {
    const result: PurityResult = {
      modules: [],
      summary: { pure: 60, effectful: 40, percentage: 60 },
    };
    const drift = detectPurityDrift(result, ['purity-baseline:70']);
    expect(drift.length).toBe(1);
    expect(drift[0]).toContain('60%');
  });

  it('returns empty when no baseline set', () => {
    const result: PurityResult = {
      modules: [],
      summary: { pure: 30, effectful: 70, percentage: 30 },
    };
    const drift = detectPurityDrift(result, []);
    expect(drift).toEqual([]);
  });
});
