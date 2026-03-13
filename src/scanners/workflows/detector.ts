import { join } from 'node:path';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { discoverFiles, readFileContent, fileExists } from '../../shared/fs.js';

export interface RouteInfo {
  method: string;
  path: string;
  handler: string;
  file: string;
  middleware?: string[];
  hasAuth?: boolean;
  hasValidation?: boolean;
  errorHandler?: string;
}

export interface WorkflowResult {
  frameworkType: string;
  routes: RouteInfo[];
}

type FrameworkType = 'express' | 'nextjs' | 'flask' | 'django' | 'spring' | 'unknown';

async function detectFramework(repoRoot: string): Promise<FrameworkType> {
  const pkgPath = join(repoRoot, 'package.json');
  const pkgContent = await readFileContent(pkgPath);

  if (pkgContent) {
    try {
      const pkg = JSON.parse(pkgContent);
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };

      if (allDeps['next']) return 'nextjs';
      if (allDeps['express']) return 'express';
      if (allDeps['fastify']) return 'express'; // similar routing pattern
      if (allDeps['hono']) return 'express';
    } catch {
      // ignore parse errors
    }
  }

  // Check for Python frameworks
  const requirementsFiles = await discoverFiles(repoRoot, ['requirements.txt', 'Pipfile', 'pyproject.toml']);
  for (const f of requirementsFiles) {
    const content = await readFileContent(join(repoRoot, f));
    if (content?.includes('flask') || content?.includes('Flask')) return 'flask';
    if (content?.includes('django') || content?.includes('Django')) return 'django';
  }

  // Check for Spring
  const pomExists = await fileExists(join(repoRoot, 'pom.xml'));
  const gradleExists = await fileExists(join(repoRoot, 'build.gradle'));
  if (pomExists || gradleExists) return 'spring';

  return 'unknown';
}

const AUTH_PATTERN = /auth|protect|guard|jwt|session/i;
const VALIDATION_PATTERN = /valid|schema|body|param/i;

function parseExpressRoutes(content: string, file: string): RouteInfo[] {
  const routes: RouteInfo[] = [];
  const methods = ['get', 'post', 'put', 'delete', 'patch'];

  for (const method of methods) {
    // Match patterns like app.get('/path', mw1, mw2, handler) or router.get('/path', handler)
    // Capture the full arguments after the path string
    const regex = new RegExp(
      `(?:app|router)\\.${method}\\(\\s*['"\`]([^'"\`]+)['"\`]\\s*,\\s*([^)]+)\\)`,
      'g',
    );
    let match;
    while ((match = regex.exec(content)) !== null) {
      const path = match[1];
      const argsStr = match[2].trim();
      // Split args by comma, trim each
      const args = argsStr.split(',').map((a) => a.trim()).filter((a) => a.length > 0);

      // Last arg is the handler, everything before is middleware
      const handler = args[args.length - 1];
      const middlewareArgs = args.slice(0, -1);

      const route: RouteInfo = {
        method: method.toUpperCase(),
        path,
        handler,
        file,
      };

      if (middlewareArgs.length > 0) {
        route.middleware = middlewareArgs;
        route.hasAuth = middlewareArgs.some((mw) => AUTH_PATTERN.test(mw));
        route.hasValidation = middlewareArgs.some((mw) => VALIDATION_PATTERN.test(mw));
      }

      routes.push(route);
    }
  }

  return routes;
}

function parseNextjsRoutes(files: string[]): RouteInfo[] {
  const routes: RouteInfo[] = [];

  for (const file of files) {
    // Extract URL path from file path: app/api/users/route.ts -> /api/users
    const routeMatch = file.match(/app\/(.*?)\/route\.(ts|js|tsx|jsx)$/);
    if (!routeMatch) continue;

    const urlPath = '/' + routeMatch[1];

    // Next.js route files can export GET, POST, PUT, DELETE, PATCH
    const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
    // We'll check the file content for exported methods, but for detection level
    // we assume common methods based on file existence
    routes.push(
      ...methods.map((method) => ({
        method,
        path: urlPath,
        handler: `${method} handler`,
        file,
      })),
    );
  }

  return routes;
}

async function parseNextjsRoutesWithContent(
  repoRoot: string,
  files: string[],
): Promise<RouteInfo[]> {
  const routes: RouteInfo[] = [];

  for (const file of files) {
    const routeMatch = file.match(/app\/(.*?)\/route\.(ts|js|tsx|jsx)$/);
    if (!routeMatch) continue;

    const urlPath = '/' + routeMatch[1];
    const content = await readFileContent(join(repoRoot, file));
    if (!content) continue;

    const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
    for (const method of methods) {
      // Check for exported function: export async function GET or export function GET
      if (content.match(new RegExp(`export\\s+(?:async\\s+)?function\\s+${method}\\b`))) {
        routes.push({
          method,
          path: urlPath,
          handler: `${method} handler`,
          file,
        });
      }
    }
  }

  return routes;
}

export class WorkflowScanner implements Scanner<WorkflowResult> {
  name = 'workflow-detector';
  category = 'workflows' as const;

  async appliesTo(repoRoot: string): Promise<boolean> {
    const framework = await detectFramework(repoRoot);
    return framework !== 'unknown';
  }

  async scan(
    repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<WorkflowResult>> {
    const framework = await detectFramework(repoRoot);
    let routes: RouteInfo[] = [];

    if (framework === 'express') {
      const sourceFiles = await discoverFiles(repoRoot, [
        '**/*.ts',
        '**/*.js',
        '**/*.mts',
        '**/*.mjs',
      ]);

      for (const file of sourceFiles) {
        const content = await readFileContent(join(repoRoot, file));
        if (!content) continue;
        if (
          content.includes('app.get') ||
          content.includes('app.post') ||
          content.includes('router.get') ||
          content.includes('router.post') ||
          content.includes('app.put') ||
          content.includes('app.delete') ||
          content.includes('router.put') ||
          content.includes('router.delete')
        ) {
          routes.push(...parseExpressRoutes(content, file));
        }
      }
    } else if (framework === 'nextjs') {
      const routeFiles = await discoverFiles(repoRoot, [
        'app/**/route.ts',
        'app/**/route.js',
        'app/**/route.tsx',
        'app/**/route.jsx',
      ]);
      routes = await parseNextjsRoutesWithContent(repoRoot, routeFiles);
    }

    return {
      data: { frameworkType: framework, routes },
      confidence: 'MEDIUM',
      warnings: [],
      errors: [],
    };
  }
}
