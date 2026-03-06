import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { discoverFiles, readFileContent, fileExists } from '../../shared/fs.js';
import { join } from 'node:path';

export interface ConventionDetail {
  value: string;
  confidence: Confidence;
  adoptionRate?: number;
}

export interface ImportPatterns {
  barrelExports: boolean;
  pathAliases?: { adoptionRate: number; value: string };
  relativeImports?: { adoptionRate: number };
}

export interface CodeConventionResult {
  naming: ConventionDetail;
  indentation: ConventionDetail;
  quotes: ConventionDetail;
  importPatterns: ImportPatterns;
  configFilesUsed: string[];
  filesAnalyzed: number;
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

const MAX_SAMPLE = 50;

const CONFIG_FILES: { file: string; type: string }[] = [
  { file: '.editorconfig', type: 'editorconfig' },
  { file: '.prettierrc', type: 'prettier' },
  { file: '.prettierrc.json', type: 'prettier' },
  { file: '.eslintrc', type: 'eslint' },
  { file: '.eslintrc.json', type: 'eslint' },
  { file: 'biome.json', type: 'biome' },
  { file: 'rustfmt.toml', type: 'rustfmt' },
  { file: '.clang-format', type: 'clang-format' },
];

function classifyConfidence(percentage: number): Confidence {
  if (percentage > 70) return 'HIGH';
  if (percentage >= 40) return 'MEDIUM';
  return 'LOW';
}

function sampleFiles(files: string[], max: number): string[] {
  if (files.length <= max) return files;
  // Deterministic sampling: evenly spaced
  const step = files.length / max;
  const result: string[] = [];
  for (let i = 0; i < max; i++) {
    result.push(files[Math.floor(i * step)]);
  }
  return result;
}

export class CodeConventionScanner implements Scanner<CodeConventionResult> {
  name = 'code-conventions';
  category: ScanCategory = 'code-conventions';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(
    repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<CodeConventionResult>> {
    const warnings: string[] = [];
    const configFilesUsed: string[] = [];

    // 1. Check config files first
    const configOverrides = await this.checkConfigFiles(repoRoot, configFilesUsed);

    // 2. Discover and sample source files
    const allFiles = await discoverFiles(repoRoot, SOURCE_GLOBS);
    const sampled = sampleFiles(allFiles, MAX_SAMPLE);

    const fileContents: { path: string; content: string }[] = [];
    for (const file of sampled) {
      const content = await readFileContent(join(repoRoot, file));
      if (content) {
        fileContents.push({ path: file, content });
      }
    }

    if (fileContents.length === 0) {
      return {
        data: {
          naming: { value: 'unknown', confidence: 'LOW' },
          indentation: configOverrides.indentation ?? { value: 'unknown', confidence: 'LOW' },
          quotes: { value: 'unknown', confidence: 'LOW' },
          importPatterns: { barrelExports: false },
          configFilesUsed,
          filesAnalyzed: 0,
        },
        confidence: 'LOW',
        warnings: ['No source files found for code convention analysis'],
        errors: [],
      };
    }

    // 3. Detect conventions
    const indentation = configOverrides.indentation ?? this.detectIndentation(fileContents);
    const quotes = this.detectQuotes(fileContents);
    const naming = this.detectNaming(fileContents);
    const importPatterns = this.detectImportPatterns(fileContents);

    const overallConfidence = this.averageConfidence([
      indentation.confidence,
      quotes.confidence,
      naming.confidence,
    ]);

    return {
      data: {
        naming,
        indentation,
        quotes,
        importPatterns,
        configFilesUsed,
        filesAnalyzed: fileContents.length,
      },
      confidence: overallConfidence,
      warnings,
      errors: [],
    };
  }

  private async checkConfigFiles(
    repoRoot: string,
    configFilesUsed: string[],
  ): Promise<{ indentation?: ConventionDetail }> {
    const overrides: { indentation?: ConventionDetail } = {};

    for (const { file, type } of CONFIG_FILES) {
      const fullPath = join(repoRoot, file);
      if (await fileExists(fullPath)) {
        configFilesUsed.push(file);
        const content = await readFileContent(fullPath);
        if (!content) continue;

        if (type === 'editorconfig') {
          overrides.indentation = this.parseEditorConfig(content);
        }
      }
    }

    return overrides;
  }

  private parseEditorConfig(content: string): ConventionDetail {
    const lines = content.split('\n');
    let indentStyle = '';
    let indentSize = '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('indent_style')) {
        const value = trimmed.split('=')[1]?.trim();
        if (value) indentStyle = value;
      }
      if (trimmed.startsWith('indent_size')) {
        const value = trimmed.split('=')[1]?.trim();
        if (value) indentSize = value;
      }
    }

    if (indentStyle === 'tab') {
      return { value: 'tabs', confidence: 'HIGH' };
    }
    if (indentStyle === 'space' && indentSize) {
      return { value: `${indentSize}-space`, confidence: 'HIGH' };
    }
    if (indentStyle === 'space') {
      return { value: '2-space', confidence: 'MEDIUM' };
    }

    return { value: 'unknown', confidence: 'LOW' };
  }

  private detectIndentation(
    files: { path: string; content: string }[],
  ): ConventionDetail {
    let twoSpace = 0;
    let fourSpace = 0;
    let tabs = 0;
    let total = 0;

    for (const { content } of files) {
      const lines = content.split('\n').slice(0, 100);
      for (const line of lines) {
        if (line.length === 0 || line.trim().length === 0) continue;
        const match = line.match(/^(\s+)/);
        if (!match) continue;
        total++;
        const indent = match[1];
        if (indent.includes('\t')) {
          tabs++;
        } else if (indent.length % 4 === 0) {
          fourSpace++;
        } else if (indent.length % 2 === 0) {
          twoSpace++;
        }
      }
    }

    if (total === 0) {
      return { value: 'unknown', confidence: 'LOW' };
    }

    const winner = Math.max(twoSpace, fourSpace, tabs);
    let value: string;
    if (winner === tabs) value = 'tabs';
    else if (winner === fourSpace) value = '4-space';
    else value = '2-space';

    const percentage = (winner / total) * 100;
    return {
      value,
      confidence: classifyConfidence(percentage),
      adoptionRate: Math.round(percentage),
    };
  }

  private detectQuotes(
    files: { path: string; content: string }[],
  ): ConventionDetail {
    let single = 0;
    let double = 0;

    for (const { content } of files) {
      // Count string literals, avoiding template literals and inside strings
      const singleMatches = content.match(/(?<!=)'[^']*'/g);
      const doubleMatches = content.match(/(?<!=)"[^"]*"/g);
      if (singleMatches) single += singleMatches.length;
      if (doubleMatches) double += doubleMatches.length;
    }

    const total = single + double;
    if (total === 0) {
      return { value: 'unknown', confidence: 'LOW' };
    }

    const dominant = single >= double ? 'single' : 'double';
    const dominantCount = dominant === 'single' ? single : double;
    const percentage = (dominantCount / total) * 100;

    return {
      value: dominant,
      confidence: classifyConfidence(percentage),
      adoptionRate: Math.round(percentage),
    };
  }

  private detectNaming(
    files: { path: string; content: string }[],
  ): ConventionDetail {
    let camelCase = 0;
    let pascalCase = 0;
    let snakeCase = 0;
    let total = 0;

    const exportedNameRegex =
      /export\s+(?:function|const|let)\s+([a-zA-Z_]\w*)/g;

    for (const { content } of files) {
      let match;
      while ((match = exportedNameRegex.exec(content)) !== null) {
        const name = match[1];
        total++;
        if (/^[a-z][a-zA-Z0-9]*$/.test(name)) {
          camelCase++;
        } else if (/^[A-Z][a-zA-Z0-9]*$/.test(name)) {
          pascalCase++;
        } else if (/^[a-z][a-z0-9_]*$/.test(name)) {
          snakeCase++;
        }
      }
    }

    if (total === 0) {
      return { value: 'unknown', confidence: 'LOW' };
    }

    const counts = [
      { name: 'camelCase', count: camelCase },
      { name: 'PascalCase', count: pascalCase },
      { name: 'snake_case', count: snakeCase },
    ];
    counts.sort((a, b) => b.count - a.count);

    const winner = counts[0];
    const percentage = (winner.count / total) * 100;

    return {
      value: winner.name,
      confidence: classifyConfidence(percentage),
      adoptionRate: Math.round(percentage),
    };
  }

  private detectImportPatterns(
    files: { path: string; content: string }[],
  ): ImportPatterns {
    let barrelExports = false;
    let pathAliasCount = 0;
    let relativeCount = 0;
    let totalImports = 0;

    const importRegex = /import\s+.*from\s+['"]([^'"]+)['"]/g;

    for (const { path, content } of files) {
      // Check for barrel exports (index files with re-exports)
      if (path.endsWith('index.ts') || path.endsWith('index.js')) {
        if (/export\s+\{[^}]+\}\s+from/.test(content)) {
          barrelExports = true;
        }
      }

      let match;
      while ((match = importRegex.exec(content)) !== null) {
        const importPath = match[1];
        totalImports++;
        if (importPath.startsWith('@/') || importPath.startsWith('~/')) {
          pathAliasCount++;
        } else if (importPath.startsWith('.')) {
          relativeCount++;
        }
      }
    }

    const result: ImportPatterns = { barrelExports };

    if (totalImports > 0 && pathAliasCount > 0) {
      const localImports = pathAliasCount + relativeCount;
      if (localImports > 0) {
        result.pathAliases = {
          adoptionRate: Math.round((pathAliasCount / localImports) * 100),
          value: '@/ path aliases',
        };
      }
    }

    if (totalImports > 0 && relativeCount > 0) {
      const localImports = pathAliasCount + relativeCount;
      if (localImports > 0) {
        result.relativeImports = {
          adoptionRate: Math.round((relativeCount / localImports) * 100),
        };
      }
    }

    return result;
  }

  private averageConfidence(confidences: Confidence[]): Confidence {
    const levels: Record<Confidence, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };
    const sum = confidences.reduce((acc, c) => acc + levels[c], 0);
    const avg = sum / confidences.length;
    if (avg >= 2.5) return 'HIGH';
    if (avg >= 1.5) return 'MEDIUM';
    return 'LOW';
  }
}
