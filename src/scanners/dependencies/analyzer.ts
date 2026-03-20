import { join } from 'node:path';
import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { Scanner, ScanResult } from '../types.js';
import { discoverFiles, readFileContent, fileExists } from '../../shared/fs.js';

export interface DeprecatedDep {
  name: string;
  reason: string;
  suggestion: string;
}

export interface VersionMismatch {
  name: string;
  expected: string;
  actual: string;
}

export interface PendingMigration {
  file: string;
  type: string;
}

export interface DependencyResult {
  deprecated: DeprecatedDep[];
  mismatches: VersionMismatch[];
  pendingMigrations: PendingMigration[];
}

const DEPRECATED_NPM: Record<string, { reason: string; suggestion: string }> = {
  request: {
    reason: 'Deprecated since 2020, no longer maintained',
    suggestion: 'Use undici, got, or node-fetch',
  },
  moment: {
    reason: 'In maintenance mode, recommends alternatives',
    suggestion: 'Use dayjs, date-fns, or Temporal API',
  },
  tslint: {
    reason: 'Deprecated in favor of ESLint',
    suggestion: 'Use @typescript-eslint/eslint-plugin',
  },
  'node-uuid': { reason: 'Renamed to uuid', suggestion: 'Use uuid package' },
  'node-sass': { reason: 'Deprecated in favor of Dart Sass', suggestion: 'Use sass (dart-sass)' },
  bower: { reason: 'Deprecated package manager', suggestion: 'Use npm or yarn directly' },
  'left-pad': {
    reason: 'Unnecessary, use String.prototype.padStart',
    suggestion: 'Use native padStart()',
  },
  querystring: { reason: 'Deprecated Node.js built-in', suggestion: 'Use URLSearchParams' },
};

const MIGRATION_DIRS = [
  { pattern: 'prisma/migrations', type: 'prisma' },
  { pattern: 'db/migrate', type: 'rails' },
  { pattern: 'migrations', type: 'generic' },
  { pattern: 'alembic/versions', type: 'alembic' },
];

export class DependencyScanner implements Scanner<DependencyResult> {
  name = 'dependency-analyzer';
  category: ScanCategory = 'dependencies';

  async appliesTo(repoRoot: string): Promise<boolean> {
    const manifests = ['package.json', 'Cargo.toml', 'pyproject.toml', 'go.mod', 'pom.xml'];
    for (const manifest of manifests) {
      if (await fileExists(join(repoRoot, manifest))) {
        return true;
      }
    }
    return false;
  }

  async scan(repoRoot: string, _context: ScanContext): Promise<ScanResult<DependencyResult>> {
    const warnings: string[] = [];
    const deprecated: DeprecatedDep[] = [];
    const mismatches: VersionMismatch[] = [];
    const pendingMigrations: PendingMigration[] = [];

    // Check package.json
    try {
      const pkgContent = await readFileContent(join(repoRoot, 'package.json'));
      if (pkgContent) {
        const pkg = JSON.parse(pkgContent);
        const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };

        // Check deprecated packages
        for (const [name, info] of Object.entries(DEPRECATED_NPM)) {
          if (allDeps[name]) {
            deprecated.push({ name, reason: info.reason, suggestion: info.suggestion });
          }
        }

        // Check version mismatches: @types/* vs actual package
        const deps = pkg.dependencies ?? {};
        const devDeps = pkg.devDependencies ?? {};
        for (const [typeName, typeVersion] of Object.entries(devDeps)) {
          if (typeName.startsWith('@types/')) {
            const actualName = typeName.replace('@types/', '');
            const actualVersion = deps[actualName] as string | undefined;
            if (actualVersion && typeVersion) {
              const typeMajor = extractMajor(typeVersion as string);
              const actualMajor = extractMajor(actualVersion);
              if (typeMajor !== null && actualMajor !== null && typeMajor !== actualMajor) {
                mismatches.push({
                  name: `${actualName} / ${typeName}`,
                  expected: `Major version ${actualMajor} (from ${actualName}@${actualVersion})`,
                  actual: `Major version ${typeMajor} (from ${typeName}@${typeVersion})`,
                });
              }
            }
          }
        }

        // Check for lock file
        const hasLock =
          (await fileExists(join(repoRoot, 'package-lock.json'))) ||
          (await fileExists(join(repoRoot, 'yarn.lock'))) ||
          (await fileExists(join(repoRoot, 'pnpm-lock.yaml'))) ||
          (await fileExists(join(repoRoot, 'bun.lockb')));
        if (!hasLock) {
          warnings.push('No lock file found - dependency versions may not be deterministic');
        }
      }
    } catch (err) {
      warnings.push(`Failed to analyze package.json: ${String(err)}`);
    }

    // Check migration directories
    for (const migDir of MIGRATION_DIRS) {
      try {
        const files = await discoverFiles(repoRoot, [`${migDir.pattern}/**/*`]);
        for (const file of files) {
          if (file.endsWith('.sql') || file.endsWith('.py') || file.endsWith('.rb')) {
            pendingMigrations.push({ file, type: migDir.type });
          }
        }
      } catch {
        // Migration dir not found, fine
      }
    }

    const confidence: Confidence =
      deprecated.length > 0 || mismatches.length > 0 ? 'HIGH' : 'MEDIUM';

    return {
      data: { deprecated, mismatches, pendingMigrations },
      confidence,
      warnings,
      errors: [],
    };
  }
}

function extractMajor(version: string): number | null {
  const match = version.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}
