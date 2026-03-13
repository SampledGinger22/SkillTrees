import { describe, it, expect, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';
import { WorkflowScanner } from '../../../src/scanners/workflows/detector.js';
import { createScanContext } from '../../../src/pipeline/context.js';

describe('WorkflowScanner', () => {
  let repoDir: string;

  afterEach(() => {
    if (repoDir) cleanupTempRepo(repoDir);
  });

  it('detects Express routes and maps route-to-handler', async () => {
    repoDir = createTempRepo({
      'src/routes/users.ts': `
import { Router } from 'express';
const router = Router();

router.get('/users', getUsers);
router.post('/users', createUser);
router.get('/users/:id', getUserById);

export default router;
`,
      'src/index.ts': `
import express from 'express';
const app = express();
app.get('/health', healthCheck);
`,
      'package.json': '{"dependencies":{"express":"^4.0.0"}}',
    });

    const scanner = new WorkflowScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.frameworkType).toBe('express');
    expect(result.data.routes.length).toBeGreaterThanOrEqual(3);

    const getPaths = result.data.routes
      .filter((r) => r.method === 'GET')
      .map((r) => r.path);
    expect(getPaths).toContain('/users');
    expect(getPaths).toContain('/users/:id');
  });

  it('detects Next.js API routes from app/api/**/route.ts pattern', async () => {
    repoDir = createTempRepo({
      'app/api/users/route.ts': `
export async function GET() { return Response.json([]); }
export async function POST() { return Response.json({}); }
`,
      'app/api/posts/[id]/route.ts': `
export async function GET() { return Response.json({}); }
export async function DELETE() { return Response.json({}); }
`,
      'package.json': '{"dependencies":{"next":"^14.0.0"}}',
    });

    const scanner = new WorkflowScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.frameworkType).toBe('nextjs');
    expect(result.data.routes.length).toBeGreaterThanOrEqual(4);

    const paths = result.data.routes.map((r) => r.path);
    expect(paths).toContain('/api/users');
    expect(paths).toContain('/api/posts/[id]');
  });

  it('captures middleware, hasAuth, and hasValidation from Express routes', async () => {
    repoDir = createTempRepo({
      'src/routes/users.ts': `
import { Router } from 'express';
const router = Router();

router.get('/users', authGuard, getUsers);
router.post('/users', authGuard, validateBody, createUser);
router.get('/public', getPublic);

export default router;
`,
      'package.json': '{"dependencies":{"express":"^4.0.0"}}',
    });

    const scanner = new WorkflowScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const authRoute = result.data.routes.find(
      (r) => r.path === '/users' && r.method === 'GET',
    );
    expect(authRoute).toBeDefined();
    expect(authRoute!.middleware).toContain('authGuard');
    expect(authRoute!.hasAuth).toBe(true);

    const postRoute = result.data.routes.find(
      (r) => r.path === '/users' && r.method === 'POST',
    );
    expect(postRoute).toBeDefined();
    expect(postRoute!.middleware).toContain('authGuard');
    expect(postRoute!.middleware).toContain('validateBody');
    expect(postRoute!.hasAuth).toBe(true);
    expect(postRoute!.hasValidation).toBe(true);

    const publicRoute = result.data.routes.find((r) => r.path === '/public');
    expect(publicRoute).toBeDefined();
    expect(publicRoute!.hasAuth).toBeFalsy();
  });

  it('returns false from appliesTo when no framework detected', async () => {
    repoDir = createTempRepo({
      'src/index.ts': 'console.log("hello");',
      'package.json': '{"dependencies":{}}',
    });

    const scanner = new WorkflowScanner();
    expect(await scanner.appliesTo(repoDir)).toBe(false);
  });
});
