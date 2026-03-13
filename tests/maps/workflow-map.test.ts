import { describe, it, expect, vi } from 'vitest';
import { renderWorkflowMap } from '../../src/maps/workflow-map.js';
import type { WorkflowResult } from '../../src/scanners/workflows/detector.js';

// Mock buildMapFrontmatter to avoid timestamp non-determinism
vi.mock('../../src/maps/frontmatter.js', () => ({
  buildMapFrontmatter: vi.fn(() => '---\ndomain: workflow\n---'),
}));

describe('renderWorkflowMap', () => {
  const baseResult: WorkflowResult = {
    frameworkType: 'express',
    routes: [
      {
        method: 'GET',
        path: '/users',
        handler: 'getUsers',
        file: 'src/routes/users.ts',
        middleware: ['authGuard', 'validateQuery'],
        hasAuth: true,
        hasValidation: true,
      },
      {
        method: 'POST',
        path: '/users',
        handler: 'createUser',
        file: 'src/routes/users.ts',
        middleware: ['authGuard'],
        hasAuth: true,
      },
      {
        method: 'GET',
        path: '/health',
        handler: 'healthCheck',
        file: 'src/routes/health.ts',
      },
    ],
  };

  it('starts with frontmatter and # Workflow Map heading', () => {
    const output = renderWorkflowMap(baseResult, 'task start', []);
    expect(output).toContain('---\ndomain: workflow\n---');
    expect(output).toContain('# Workflow Map');
  });

  it('groups routes by file', () => {
    const output = renderWorkflowMap(baseResult, 'task start', []);
    expect(output).toContain('src/routes/users.ts');
    expect(output).toContain('src/routes/health.ts');
  });

  it('shows method and path for each route', () => {
    const output = renderWorkflowMap(baseResult, 'task start', []);
    expect(output).toContain('GET /users');
    expect(output).toContain('POST /users');
    expect(output).toContain('GET /health');
  });

  it('shows middleware chain when present', () => {
    const output = renderWorkflowMap(baseResult, 'task start', []);
    expect(output).toContain('authGuard');
    expect(output).toContain('validateQuery');
  });

  it('shows auth and validation indicators', () => {
    const output = renderWorkflowMap(baseResult, 'task start', []);
    // Auth indicator should appear for routes with hasAuth
    expect(output).toMatch(/auth/i);
  });

  it('cross-links to schema-map.md for entity references', () => {
    const resultWithEntity: WorkflowResult = {
      frameworkType: 'express',
      routes: [
        {
          method: 'GET',
          path: '/users',
          handler: 'getUsers',
          file: 'src/routes/users.ts',
        },
      ],
    };
    const output = renderWorkflowMap(resultWithEntity, 'task start', []);
    expect(output).toContain('schema-map.md');
  });

  it('includes drift section when unprotected routes detected with auth pattern', () => {
    const output = renderWorkflowMap(baseResult, 'task start', ['middleware:auth']);
    expect(output).toContain('## Drift');
    expect(output).toContain('GET /health');
  });

  it('omits drift section when no drift detected', () => {
    const output = renderWorkflowMap(baseResult, 'task start', []);
    expect(output).not.toContain('## Drift');
  });

  it('handles empty routes gracefully', () => {
    const emptyResult: WorkflowResult = { frameworkType: 'express', routes: [] };
    const output = renderWorkflowMap(emptyResult, 'manual', []);
    expect(output).toContain('# Workflow Map');
    expect(output).not.toContain('undefined');
  });
});
