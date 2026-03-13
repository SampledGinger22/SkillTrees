import { join, dirname, resolve, relative } from 'node:path';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { discoverFiles, readFileContent } from '../../shared/fs.js';

export interface DependencyGraphResult {
  graph: Record<string, string[]>;
  highFanIn: Array<{ file: string; importers: number }>;
  highFanOut: Array<{ file: string; imports: number }>;
  potentialCircular: Array<[string, string]>;
  transitiveConsumers?: Record<string, string[]>;
  testCoverage?: Record<string, boolean>;
}

const MAX_FILES = 200;

/**
 * Parse import/require statements from file content.
 * Returns an array of raw import specifiers (relative paths only).
 */
function parseImports(content: string): string[] {
  const imports: string[] = [];

  // ES import: import ... from './path' or import './path'
  const esImportRegex = /import\s+(?:.*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let match;
  while ((match = esImportRegex.exec(content)) !== null) {
    if (match[1].startsWith('.')) {
      imports.push(match[1]);
    }
  }

  // require: require('./path')
  const requireRegex = /require\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = requireRegex.exec(content)) !== null) {
    if (match[1].startsWith('.')) {
      imports.push(match[1]);
    }
  }

  return imports;
}

/**
 * Resolve a relative import specifier to a normalized file path.
 */
function resolveImport(
  importPath: string,
  fromFile: string,
  allFiles: Set<string>,
): string | null {
  const fromDir = dirname(fromFile);
  // Remove leading ./ from fromFile's directory
  let resolved = join(fromDir, importPath).replace(/\\/g, '/');

  // Normalize: remove ./ prefix if present
  if (resolved.startsWith('./')) {
    resolved = resolved.substring(2);
  }

  // Try exact match
  if (allFiles.has(resolved)) return resolved;

  // Try with common extensions
  const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mts', '.mjs'];
  for (const ext of extensions) {
    if (allFiles.has(resolved + ext)) return resolved + ext;
  }

  // Try with /index
  for (const ext of extensions) {
    if (allFiles.has(resolved + '/index' + ext)) return resolved + '/index' + ext;
  }

  return null;
}

export class DependencyGraphScanner implements Scanner<DependencyGraphResult> {
  name = 'dependency-graph';
  category = 'dependencies' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(
    repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<DependencyGraphResult>> {
    const sourceFiles = await discoverFiles(repoRoot, [
      '**/*.ts',
      '**/*.tsx',
      '**/*.js',
      '**/*.jsx',
      '**/*.mts',
      '**/*.mjs',
    ]);

    // Limit to MAX_FILES
    const sampled = sourceFiles.slice(0, MAX_FILES);
    const fileSet = new Set(sampled);

    const graph: Record<string, string[]> = {};
    const importedBy: Map<string, Set<string>> = new Map();

    for (const file of sampled) {
      const content = await readFileContent(join(repoRoot, file));
      if (!content) continue;

      const rawImports = parseImports(content);
      const resolvedImports: string[] = [];

      for (const imp of rawImports) {
        const resolved = resolveImport(imp, file, fileSet);
        if (resolved) {
          resolvedImports.push(resolved);

          // Track reverse mapping
          if (!importedBy.has(resolved)) {
            importedBy.set(resolved, new Set());
          }
          importedBy.get(resolved)!.add(file);
        }
      }

      if (resolvedImports.length > 0) {
        graph[file] = resolvedImports;
      }
    }

    // Calculate high fan-in (most imported modules)
    const highFanIn = Array.from(importedBy.entries())
      .map(([file, importers]) => ({ file, importers: importers.size }))
      .sort((a, b) => b.importers - a.importers)
      .slice(0, 10);

    // Calculate high fan-out (most importing modules)
    const highFanOut = Object.entries(graph)
      .map(([file, imports]) => ({ file, imports: imports.length }))
      .sort((a, b) => b.imports - a.imports)
      .slice(0, 10);

    // Detect potential circular dependencies (A imports B and B imports A)
    const potentialCircular: Array<[string, string]> = [];
    const checked = new Set<string>();

    for (const [file, imports] of Object.entries(graph)) {
      for (const imported of imports) {
        const pair = [file, imported].sort().join('::');
        if (checked.has(pair)) continue;
        checked.add(pair);

        if (graph[imported]?.includes(file)) {
          potentialCircular.push([file, imported]);
        }
      }
    }

    // Compute transitive consumers (2 levels deep)
    // For each file, find who imports it (level 1), then who imports those (level 2)
    const transitiveConsumers: Record<string, string[]> = {};
    for (const file of sampled) {
      const directImporters = importedBy.get(file);
      if (!directImporters || directImporters.size === 0) continue;

      const level2 = new Set<string>();
      for (const importer of directImporters) {
        const secondLevel = importedBy.get(importer);
        if (secondLevel) {
          for (const s of secondLevel) {
            if (s !== file && !directImporters.has(s)) {
              level2.add(s);
            }
          }
        }
      }

      if (level2.size > 0) {
        transitiveConsumers[file] = Array.from(level2);
      }
    }

    // Compute test coverage using basename matching
    const testCoverage: Record<string, boolean> = {};
    const testFileBasenames = new Set<string>();

    for (const file of sampled) {
      if (/\.(test|spec)\.\w+$/.test(file) || file.includes('__tests__/')) {
        // Extract the base name the test covers
        const basename = file
          .replace(/.*[/\\]/, '') // get filename
          .replace(/\.(test|spec)\./, '.'); // remove .test. or .spec.
        testFileBasenames.add(basename.replace(/\.\w+$/, '')); // remove extension
      }
    }

    for (const file of sampled) {
      // Skip test files themselves
      if (/\.(test|spec)\.\w+$/.test(file) || file.includes('__tests__/')) continue;

      const basename = file.replace(/.*[/\\]/, '').replace(/\.\w+$/, '');
      testCoverage[file] = testFileBasenames.has(basename);
    }

    return {
      data: { graph, highFanIn, highFanOut, potentialCircular, transitiveConsumers, testCoverage },
      confidence: 'MEDIUM',
      warnings: [],
      errors: [],
    };
  }
}
