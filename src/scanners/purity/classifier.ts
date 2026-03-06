import { join } from 'node:path';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { discoverFiles, readFileContent } from '../../shared/fs.js';

export interface ModuleClassification {
  file: string;
  classification: 'pure' | 'effectful';
  reasons: string[];
}

export interface PurityResult {
  modules: ModuleClassification[];
  summary: {
    pure: number;
    effectful: number;
    percentage: number;
  };
}

/**
 * Known effectful module patterns.
 * If a file imports any of these, it's classified as effectful.
 */
const EFFECTFUL_IMPORTS: Array<{ pattern: RegExp; reason: string }> = [
  // Node.js built-in I/O
  { pattern: /['"](?:node:)?fs(?:\/promises)?['"]/, reason: 'File system I/O (fs)' },
  { pattern: /['"](?:node:)?http['"]/, reason: 'HTTP module' },
  { pattern: /['"](?:node:)?https['"]/, reason: 'HTTPS module' },
  { pattern: /['"](?:node:)?net['"]/, reason: 'Network module' },
  { pattern: /['"](?:node:)?child_process['"]/, reason: 'Child process (shell)' },
  { pattern: /['"](?:node:)?dgram['"]/, reason: 'UDP sockets' },

  // Database drivers / ORMs
  { pattern: /['"]pg['"]/, reason: 'PostgreSQL driver' },
  { pattern: /['"]mysql2?['"]/, reason: 'MySQL driver' },
  { pattern: /['"]mongodb['"]/, reason: 'MongoDB driver' },
  { pattern: /['"]@prisma\/client['"]/, reason: 'Prisma ORM client' },
  { pattern: /['"]typeorm['"]/, reason: 'TypeORM' },
  { pattern: /['"]sequelize['"]/, reason: 'Sequelize ORM' },
  { pattern: /['"]drizzle-orm['"]/, reason: 'Drizzle ORM' },
  { pattern: /['"]mongoose['"]/, reason: 'Mongoose ODM' },

  // HTTP clients
  { pattern: /['"]axios['"]/, reason: 'Axios HTTP client' },
  { pattern: /['"]node-fetch['"]/, reason: 'Node fetch HTTP client' },
  { pattern: /['"]got['"]/, reason: 'Got HTTP client' },

  // Cloud SDKs
  { pattern: /['"]@aws-sdk\//, reason: 'AWS SDK' },
  { pattern: /['"]@google-cloud\//, reason: 'Google Cloud SDK' },
  { pattern: /['"]@azure\//, reason: 'Azure SDK' },
];

/**
 * Effectful code patterns (not imports but in-code usage).
 */
const EFFECTFUL_CODE: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\bprocess\.exit\b/, reason: 'Process exit call' },
  { pattern: /\bprocess\.env\b/, reason: 'Environment variable access' },
  { pattern: /\bfetch\s*\(/, reason: 'Global fetch call' },
];

function classifyModule(content: string): { classification: 'pure' | 'effectful'; reasons: string[] } {
  const reasons: string[] = [];

  for (const { pattern, reason } of EFFECTFUL_IMPORTS) {
    if (pattern.test(content)) {
      reasons.push(reason);
    }
  }

  for (const { pattern, reason } of EFFECTFUL_CODE) {
    if (pattern.test(content)) {
      reasons.push(reason);
    }
  }

  return {
    classification: reasons.length > 0 ? 'effectful' : 'pure',
    reasons,
  };
}

export class PurityScanner implements Scanner<PurityResult> {
  name = 'purity-classifier';
  category = 'dependencies' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(
    repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<PurityResult>> {
    const sourceFiles = await discoverFiles(repoRoot, [
      '**/*.ts',
      '**/*.tsx',
      '**/*.js',
      '**/*.jsx',
      '**/*.mts',
      '**/*.mjs',
    ]);

    const modules: ModuleClassification[] = [];

    for (const file of sourceFiles) {
      const content = await readFileContent(join(repoRoot, file));
      if (!content) continue;

      const { classification, reasons } = classifyModule(content);
      modules.push({ file, classification, reasons });
    }

    const pure = modules.filter((m) => m.classification === 'pure').length;
    const effectful = modules.filter((m) => m.classification === 'effectful').length;
    const total = modules.length;

    return {
      data: {
        modules,
        summary: {
          pure,
          effectful,
          percentage: total > 0 ? Math.round((pure / total) * 100) : 0,
        },
      },
      confidence: 'MEDIUM',
      warnings: [],
      errors: [],
    };
  }
}
