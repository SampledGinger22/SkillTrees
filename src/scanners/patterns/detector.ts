import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { discoverFiles, readFileContent } from '../../shared/fs.js';
import {
  analyzePartialPatterns,
  type DetectedPattern,
  type PartialPatternResult,
} from './partial.js';
import { join } from 'node:path';

export interface PatternResult {
  patterns: PartialPatternResult[];
}

const SOURCE_GLOBS = [
  '**/*.ts',
  '**/*.tsx',
  '**/*.js',
  '**/*.jsx',
  '**/*.py',
  '**/*.rs',
  '**/*.go',
];

const MAX_SAMPLE = 100;

export class PatternScanner implements Scanner<PatternResult> {
  name = 'pattern-detector';
  category: ScanCategory = 'patterns';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(
    repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<PatternResult>> {
    const files = await discoverFiles(repoRoot, SOURCE_GLOBS);

    if (files.length === 0) {
      return {
        data: { patterns: [] },
        confidence: 'LOW',
        warnings: ['No source files found for pattern detection'],
        errors: [],
      };
    }

    // Sample files
    const sampled = sampleFiles(files, MAX_SAMPLE);
    const fileContents = new Map<string, string>();

    for (const file of sampled) {
      const content = await readFileContent(join(repoRoot, file));
      if (content) {
        fileContents.set(file, content);
      }
    }

    if (fileContents.size === 0) {
      return {
        data: { patterns: [] },
        confidence: 'LOW',
        warnings: ['Could not read any source files'],
        errors: [],
      };
    }

    const detected: DetectedPattern[] = [];

    // Detect barrel exports
    detectBarrelExports(fileContents, detected);

    // Detect named vs default exports
    detectExportPatterns(fileContents, detected);

    // Detect try-catch error handling
    detectTryCatch(fileContents, detected);

    // Detect functional components (React)
    detectFunctionalComponents(fileContents, detected);

    // Run through partial analysis
    const patterns = analyzePartialPatterns(detected);

    const confidence: Confidence =
      patterns.length > 0 ? 'MEDIUM' : 'LOW';

    return {
      data: { patterns },
      confidence,
      warnings: [],
      errors: [],
    };
  }
}

function sampleFiles(files: string[], max: number): string[] {
  if (files.length <= max) return files;
  // Deterministic sampling: take evenly spaced files
  const step = files.length / max;
  const result: string[] = [];
  for (let i = 0; i < max; i++) {
    result.push(files[Math.floor(i * step)]);
  }
  return result;
}

function detectBarrelExports(
  fileContents: Map<string, string>,
  detected: DetectedPattern[],
): void {
  const indexFiles: string[] = [];
  const nonIndexFiles: string[] = [];
  const reExportRegex = /export\s+\{[^}]+\}\s+from\s+['"]/;

  for (const [file, content] of fileContents) {
    const basename = file.split('/').pop() ?? '';
    if (basename.startsWith('index.')) {
      if (reExportRegex.test(content)) {
        indexFiles.push(file);
      }
    } else {
      nonIndexFiles.push(file);
    }
  }

  // Only report if there are directories with barrel files
  if (indexFiles.length > 0) {
    // Get directories that have index files
    const barrelDirs = new Set(
      indexFiles.map((f) => f.split('/').slice(0, -1).join('/')),
    );
    const dirsWithoutBarrel: string[] = [];
    const dirsWithBarrel: string[] = [];

    // Check which non-index files' directories have barrels
    const allDirs = new Set(
      [...fileContents.keys()]
        .filter((f) => !(f.split('/').pop() ?? '').startsWith('index.'))
        .map((f) => f.split('/').slice(0, -1).join('/')),
    );

    for (const dir of allDirs) {
      if (barrelDirs.has(dir)) {
        dirsWithBarrel.push(dir);
      } else {
        dirsWithoutBarrel.push(dir);
      }
    }

    const allDirsArray = [...allDirs];
    detected.push({
      name: 'barrel-exports',
      description: 'Re-exports via index.ts barrel files',
      category: 'exports',
      applicableFiles: allDirsArray,
      adherentFiles: dirsWithBarrel,
      nonAdherentFiles: dirsWithoutBarrel,
    });
  }
}

function detectExportPatterns(
  fileContents: Map<string, string>,
  detected: DetectedPattern[],
): void {
  const namedExportRegex = /export\s+(function|const|class|let|type|interface)\s+/;
  const defaultExportRegex = /export\s+default\s+/;

  const applicableFiles: string[] = [];
  const namedExportFiles: string[] = [];
  const defaultExportFiles: string[] = [];

  for (const [file, content] of fileContents) {
    // Skip index files
    if ((file.split('/').pop() ?? '').startsWith('index.')) continue;

    const hasNamedExport = namedExportRegex.test(content);
    const hasDefaultExport = defaultExportRegex.test(content);

    if (hasNamedExport || hasDefaultExport) {
      applicableFiles.push(file);
      if (hasNamedExport && !hasDefaultExport) {
        namedExportFiles.push(file);
      } else if (hasDefaultExport) {
        defaultExportFiles.push(file);
      }
    }
  }

  if (applicableFiles.length > 0) {
    detected.push({
      name: 'named-exports',
      description: 'Prefers named exports over default exports',
      category: 'exports',
      applicableFiles,
      adherentFiles: namedExportFiles,
      nonAdherentFiles: defaultExportFiles,
    });
  }
}

function detectTryCatch(
  fileContents: Map<string, string>,
  detected: DetectedPattern[],
): void {
  const tryCatchRegex = /try\s*\{[\s\S]*?\}\s*catch/;
  const asyncFnRegex = /async\s+(function\s+\w+|[\w]+\s*=\s*async)/;

  const applicableFiles: string[] = [];
  const adherentFiles: string[] = [];
  const nonAdherentFiles: string[] = [];

  for (const [file, content] of fileContents) {
    // Only consider files with async functions as applicable
    if (asyncFnRegex.test(content) || tryCatchRegex.test(content)) {
      applicableFiles.push(file);
      if (tryCatchRegex.test(content)) {
        adherentFiles.push(file);
      } else {
        nonAdherentFiles.push(file);
      }
    }
  }

  if (applicableFiles.length > 0) {
    detected.push({
      name: 'try-catch',
      description: 'Uses try-catch for error handling in async code',
      category: 'error-handling',
      applicableFiles,
      adherentFiles,
      nonAdherentFiles,
    });
  }
}

function detectFunctionalComponents(
  fileContents: Map<string, string>,
  detected: DetectedPattern[],
): void {
  const functionalRegex = /(?:export\s+)?(?:const|function)\s+\w+.*(?:=>|:)\s*(?:JSX\.Element|React\.FC|ReactNode)/;
  const classComponentRegex = /class\s+\w+\s+extends\s+(?:React\.)?Component/;

  const applicableFiles: string[] = [];
  const adherentFiles: string[] = [];
  const nonAdherentFiles: string[] = [];

  for (const [file, content] of fileContents) {
    if (!file.endsWith('.tsx') && !file.endsWith('.jsx')) continue;

    const hasFunctional = functionalRegex.test(content);
    const hasClass = classComponentRegex.test(content);

    if (hasFunctional || hasClass) {
      applicableFiles.push(file);
      if (hasFunctional && !hasClass) {
        adherentFiles.push(file);
      } else {
        nonAdherentFiles.push(file);
      }
    }
  }

  if (applicableFiles.length > 0) {
    detected.push({
      name: 'functional-components',
      description: 'Uses functional components over class components',
      category: 'components',
      applicableFiles,
      adherentFiles,
      nonAdherentFiles,
    });
  }
}
