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

  it('returns false from appliesTo when no framework detected', async () => {
    repoDir = createTempRepo({
      'src/index.ts': 'console.log("hello");',
      'package.json': '{"dependencies":{}}',
    });

    const scanner = new WorkflowScanner();
    expect(await scanner.appliesTo(repoDir)).toBe(false);
  });
});
