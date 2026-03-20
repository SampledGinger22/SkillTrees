import { join } from 'node:path';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { discoverFiles, readFileContent } from '../../shared/fs.js';

export type EffectCategory = 'io' | 'network' | 'database' | 'state-mutation';

export interface ModuleClassification {
  file: string;
  classification: 'pure' | 'effectful';
  reasons: string[];
  effectCategories?: EffectCategory[];
  boundaryCrossings?: string[];
}

export interface PurityResult {
  modules: ModuleClassification[];
  summary: {
    pure: number;
    effectful: number;
    percentage: number;
  };
  boundaries?: Array<{ pureModule: string; effectfulImport: string }>;
}

/**
 * Known effectful module patterns.
 * If a file imports any of these, it's classified as effectful.
 */
const EFFECTFUL_IMPORTS: Array<{ pattern: RegExp; reason: string; category: EffectCategory }> = [
  // Node.js built-in I/O
  {
    pattern: /['"](?:node:)?fs(?:\/promises)?['"]/,
    reason: 'File system I/O (fs)',
    category: 'io',
  },
  { pattern: /['"](?:node:)?http['"]/, reason: 'HTTP module', category: 'network' },
  { pattern: /['"](?:node:)?https['"]/, reason: 'HTTPS module', category: 'network' },
  { pattern: /['"](?:node:)?net['"]/, reason: 'Network module', category: 'network' },
  { pattern: /['"](?:node:)?child_process['"]/, reason: 'Child process (shell)', category: 'io' },
  { pattern: /['"](?:node:)?dgram['"]/, reason: 'UDP sockets', category: 'network' },

  // Database drivers / ORMs
  { pattern: /['"]pg['"]/, reason: 'PostgreSQL driver', category: 'database' },
  { pattern: /['"]mysql2?['"]/, reason: 'MySQL driver', category: 'database' },
  { pattern: /['"]mongodb['"]/, reason: 'MongoDB driver', category: 'database' },
  { pattern: /['"]@prisma\/client['"]/, reason: 'Prisma ORM client', category: 'database' },
  { pattern: /['"]typeorm['"]/, reason: 'TypeORM', category: 'database' },
  { pattern: /['"]sequelize['"]/, reason: 'Sequelize ORM', category: 'database' },
  { pattern: /['"]drizzle-orm['"]/, reason: 'Drizzle ORM', category: 'database' },
  { pattern: /['"]mongoose['"]/, reason: 'Mongoose ODM', category: 'database' },

  // HTTP clients
  { pattern: /['"]axios['"]/, reason: 'Axios HTTP client', category: 'network' },
  { pattern: /['"]node-fetch['"]/, reason: 'Node fetch HTTP client', category: 'network' },
  { pattern: /['"]got['"]/, reason: 'Got HTTP client', category: 'network' },

  // Cloud SDKs
  { pattern: /['"]@aws-sdk\//, reason: 'AWS SDK', category: 'network' },
  { pattern: /['"]@google-cloud\//, reason: 'Google Cloud SDK', category: 'network' },
  { pattern: /['"]@azure\//, reason: 'Azure SDK', category: 'network' },
];

/**
 * Effectful code patterns (not imports but in-code usage).
 */
const EFFECTFUL_CODE: Array<{ pattern: RegExp; reason: string; category: EffectCategory }> = [
  { pattern: /\bprocess\.exit\b/, reason: 'Process exit call', category: 'state-mutation' },
  {
    pattern: /\bprocess\.env\b/,
    reason: 'Environment variable access',
    category: 'state-mutation',
  },
  { pattern: /\bfetch\s*\(/, reason: 'Global fetch call', category: 'network' },
];

function classifyModule(content: string): {
  classification: 'pure' | 'effectful';
  reasons: string[];
  effectCategories?: EffectCategory[];
} {
  const reasons: string[] = [];
  const categories = new Set<EffectCategory>();

  for (const { pattern, reason, category } of EFFECTFUL_IMPORTS) {
    if (pattern.test(content)) {
      reasons.push(reason);
      categories.add(category);
    }
  }

  for (const { pattern, reason, category } of EFFECTFUL_CODE) {
    if (pattern.test(content)) {
      reasons.push(reason);
      categories.add(category);
    }
  }

  const result: {
    classification: 'pure' | 'effectful';
    reasons: string[];
    effectCategories?: EffectCategory[];
  } = {
    classification: reasons.length > 0 ? 'effectful' : 'pure',
    reasons,
  };

  if (categories.size > 0) {
    result.effectCategories = Array.from(categories);
  }

  return result;
}

export class PurityScanner implements Scanner<PurityResult> {
  name = 'purity-classifier';
  category = 'dependencies' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(repoRoot: string, _context: ScanContext): Promise<ScanResult<PurityResult>> {
    const sourceFiles = await discoverFiles(repoRoot, [
      '**/*.ts',
      '**/*.tsx',
      '**/*.js',
      '**/*.jsx',
      '**/*.mts',
      '**/*.mjs',
    ]);

    const modules: ModuleClassification[] = [];
    const fileContents = new Map<string, string>();

    for (const file of sourceFiles) {
      const content = await readFileContent(join(repoRoot, file));
      if (!content) continue;

      fileContents.set(file, content);
      const { classification, reasons, effectCategories } = classifyModule(content);
      const mod: ModuleClassification = { file, classification, reasons };
      if (effectCategories) {
        mod.effectCategories = effectCategories;
      }
      modules.push(mod);
    }

    // Detect boundary crossings: pure modules that import effectful modules
    const effectfulFiles = new Set(
      modules.filter((m) => m.classification === 'effectful').map((m) => m.file),
    );
    const boundaries: Array<{ pureModule: string; effectfulImport: string }> = [];

    for (const mod of modules) {
      if (mod.classification !== 'pure') continue;
      const content = fileContents.get(mod.file);
      if (!content) continue;

      // Check relative imports for effectful modules
      const importRegex = /import\s+(?:.*?\s+from\s+)?['"]([^'"]+)['"]/g;
      let importMatch;
      while ((importMatch = importRegex.exec(content)) !== null) {
        const importPath = importMatch[1];
        if (!importPath.startsWith('.')) continue;

        // Resolve the import to find if it points to an effectful file
        for (const ef of effectfulFiles) {
          const efBasename = ef.replace(/.*[/\\]/, '').replace(/\.\w+$/, '');
          if (importPath.includes(efBasename)) {
            boundaries.push({ pureModule: mod.file, effectfulImport: ef });
          }
        }
      }
    }

    const pure = modules.filter((m) => m.classification === 'pure').length;
    const effectful = modules.filter((m) => m.classification === 'effectful').length;
    const total = modules.length;

    const data: PurityResult = {
      modules,
      summary: {
        pure,
        effectful,
        percentage: total > 0 ? Math.round((pure / total) * 100) : 0,
      },
    };

    if (boundaries.length > 0) {
      data.boundaries = boundaries;
    }

    return {
      data,
      confidence: 'MEDIUM',
      warnings: [],
      errors: [],
    };
  }
}
