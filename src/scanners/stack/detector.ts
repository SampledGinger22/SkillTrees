import { join } from 'node:path';
import type { Confidence, ProjectType, ScanCategory } from '../../shared/types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { Scanner, ScanResult } from '../types.js';
import { discoverFiles, readFileContent } from '../../shared/fs.js';
import { MARKERS, type StackMarker } from './markers.js';
import { parse as parseNode } from './parsers/node.js';
import { parse as parsePython } from './parsers/python.js';
import { parse as parseRust } from './parsers/rust.js';
import { parse as parseGo } from './parsers/go.js';
import { parse as parseJava } from './parsers/java.js';
import { parse as parseDotnet } from './parsers/dotnet.js';

export interface StackDetection {
  language: string;
  framework?: string;
  weight: number;
}

export interface StackResult {
  language: string;
  framework?: string;
  runtime: string;
  packageManager?: string;
  projectType?: ProjectType;
  testCommand?: string;
  lintCommand?: string;
  buildCommand?: string;
  devCommand?: string;
  allDetections: StackDetection[];
  confidence: Record<string, Confidence>;
}

interface MarkerMatch {
  marker: StackMarker;
  filePath: string;
  depth: number;
  content: string;
}

export class StackScanner implements Scanner<StackResult> {
  name = 'stack-detector';
  category: ScanCategory = 'stack';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(repoRoot: string, _context: ScanContext): Promise<ScanResult<StackResult>> {
    const warnings: string[] = [];
    const errors: string[] = [];

    const matches = await this.findMarkerMatches(repoRoot, warnings);

    if (matches.length === 0) {
      return {
        data: {
          language: 'unknown',
          runtime: 'unknown',
          allDetections: [],
          confidence: { language: 'MEDIUM' },
        },
        confidence: 'MEDIUM',
        warnings: ['No stack marker files detected in repository'],
        errors: [],
      };
    }

    // Build detections with adjusted weights (root-level gets full weight, nested gets reduced)
    const detections: StackDetection[] = [];
    let bestMatch: MarkerMatch | null = null;
    let bestScore = -1;

    for (const match of matches) {
      const adjustedWeight = match.depth === 0 ? match.marker.weight : Math.max(1, match.marker.weight - match.depth * 2);

      let framework: string | undefined;
      if (match.marker.check) {
        try {
          const checkResult = match.marker.check(match.content);
          if (checkResult?.framework) {
            framework = checkResult.framework;
          }
        } catch {
          warnings.push(`Framework check failed for ${match.filePath}`);
        }
      }

      detections.push({
        language: match.marker.indicates.language,
        framework,
        weight: adjustedWeight,
      });

      // Framework-specific markers get a bonus
      const frameworkBonus = framework ? 2 : 0;
      const score = adjustedWeight + frameworkBonus;
      if (score > bestScore) {
        bestScore = score;
        bestMatch = match;
      }
    }

    // Sort detections by weight descending
    detections.sort((a, b) => b.weight - a.weight);

    // Determine primary detection
    const primary = bestMatch!;
    let language = primary.marker.indicates.language;
    let framework: string | undefined;
    let runtime = primary.marker.indicates.runtime ?? language;
    let packageManager = primary.marker.indicates.packageManager;

    // Check for TypeScript upgrade
    if (language === 'JavaScript') {
      const hasTsConfig = matches.some(
        (m) => m.marker.file === 'tsconfig.json' || m.content.includes('"typescript"'),
      );
      if (hasTsConfig) {
        language = 'TypeScript';
      }
    }

    // Check framework from primary marker's check function
    if (primary.marker.check) {
      try {
        const checkResult = primary.marker.check(primary.content);
        if (checkResult?.framework) {
          framework = checkResult.framework;
        }
      } catch {
        // Already warned above
      }
    }

    // Detect package manager override from lock files
    for (const match of matches) {
      if (match.depth === 0) {
        if (match.marker.indicates.packageManager && match.marker.file !== 'package.json') {
          // Lock files are more authoritative for package manager
          if (['yarn.lock', 'pnpm-lock.yaml', 'bun.lockb'].includes(match.marker.file)) {
            packageManager = match.marker.indicates.packageManager;
          }
        }
      }
    }

    // Extract python package manager
    if (language === 'Python') {
      const pyprojectMatch = matches.find((m) => m.marker.file === 'pyproject.toml');
      if (pyprojectMatch) {
        try {
          const parsed = parsePython(pyprojectMatch.filePath, pyprojectMatch.content);
          if (parsed.tool) {
            packageManager = parsed.tool;
          }
        } catch {
          warnings.push('Failed to parse pyproject.toml for package manager detection');
        }
      }
    }

    // Extract commands
    const commands = await this.extractCommands(repoRoot, matches, warnings);

    const confidenceMap: Record<string, Confidence> = {
      language: 'HIGH',
      runtime: 'HIGH',
    };
    if (framework) confidenceMap['framework'] = 'HIGH';
    if (packageManager) confidenceMap['packageManager'] = 'HIGH';
    if (commands.test) confidenceMap['testCommand'] = commands.testConfidence;
    if (commands.lint) confidenceMap['lintCommand'] = commands.lintConfidence;
    if (commands.build) confidenceMap['buildCommand'] = commands.buildConfidence;

    return {
      data: {
        language,
        framework,
        runtime,
        packageManager,
        testCommand: commands.test,
        lintCommand: commands.lint,
        buildCommand: commands.build,
        devCommand: commands.dev,
        allDetections: detections,
        confidence: confidenceMap,
      },
      confidence: 'HIGH',
      warnings,
      errors,
    };
  }

  private async findMarkerMatches(repoRoot: string, warnings: string[]): Promise<MarkerMatch[]> {
    const matches: MarkerMatch[] = [];

    for (const marker of MARKERS) {
      try {
        const pattern = marker.file.includes('*') ? `**/${marker.file}` : `**/${marker.file}`;
        const files = await discoverFiles(repoRoot, [marker.file, pattern]);

        for (const file of files) {
          const fullPath = join(repoRoot, file);
          const content = await readFileContent(fullPath);
          if (content !== null) {
            const depth = file.split('/').length - 1;
            matches.push({ marker, filePath: fullPath, depth, content });
          }
        }
      } catch (err) {
        warnings.push(`Failed to scan for ${marker.file}: ${String(err)}`);
      }
    }

    return matches;
  }

  private async extractCommands(
    repoRoot: string,
    matches: MarkerMatch[],
    warnings: string[],
  ): Promise<{
    test?: string;
    lint?: string;
    build?: string;
    dev?: string;
    testConfidence: Confidence;
    lintConfidence: Confidence;
    buildConfidence: Confidence;
  }> {
    let test: string | undefined;
    let lint: string | undefined;
    let build: string | undefined;
    let dev: string | undefined;
    let testConfidence: Confidence = 'MEDIUM';
    let lintConfidence: Confidence = 'MEDIUM';
    let buildConfidence: Confidence = 'MEDIUM';

    // Check package.json scripts (highest confidence)
    const pkgMatch = matches.find((m) => m.marker.file === 'package.json' && m.depth === 0);
    if (pkgMatch) {
      try {
        const parsed = parseNode(pkgMatch.filePath, pkgMatch.content);
        if (parsed.scripts['test']) {
          test = parsed.scripts['test'];
          testConfidence = 'HIGH';
        }
        if (parsed.scripts['lint']) {
          lint = parsed.scripts['lint'];
          lintConfidence = 'HIGH';
        }
        if (parsed.scripts['build']) {
          build = parsed.scripts['build'];
          buildConfidence = 'HIGH';
        }
        if (parsed.scripts['dev']) {
          dev = parsed.scripts['dev'];
        }
      } catch {
        warnings.push('Failed to parse package.json scripts');
      }
    }

    // Check Makefile (medium confidence, lower priority than package.json)
    try {
      const makefileContent = await readFileContent(join(repoRoot, 'Makefile'));
      if (makefileContent) {
        const makeTargets = this.parseMakefileTargets(makefileContent);
        if (!test && makeTargets['test']) {
          test = makeTargets['test'];
          testConfidence = 'MEDIUM';
        }
        if (!lint && makeTargets['lint']) {
          lint = makeTargets['lint'];
          lintConfidence = 'MEDIUM';
        }
        if (!build && makeTargets['build']) {
          build = makeTargets['build'];
          buildConfidence = 'MEDIUM';
        }
      }
    } catch {
      // Makefile not found or unparseable, fine
    }

    // Check CI config files for additional command hints
    try {
      const ciFiles = await discoverFiles(repoRoot, [
        '.github/workflows/*.yml',
        '.github/workflows/*.yaml',
        '.gitlab-ci.yml',
      ]);
      for (const ciFile of ciFiles) {
        const content = await readFileContent(join(repoRoot, ciFile));
        if (content && !test) {
          // Look for test commands in CI
          const testMatch = content.match(/run:\s*(.*(?:test|jest|vitest|pytest|cargo test|go test).*)/i);
          if (testMatch) {
            test = testMatch[1].trim();
            testConfidence = 'MEDIUM';
          }
        }
      }
    } catch {
      // CI files not found, fine
    }

    return { test, lint, build, dev, testConfidence, lintConfidence, buildConfidence };
  }

  private parseMakefileTargets(content: string): Record<string, string> {
    const targets: Record<string, string> = {};
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const targetMatch = lines[i].match(/^(\w[\w-]*):/);
      if (targetMatch) {
        const name = targetMatch[1];
        // Collect the recipe lines (lines starting with tab)
        const recipe: string[] = [];
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].startsWith('\t')) {
            recipe.push(lines[j].trim());
          } else if (lines[j].trim() === '') {
            continue;
          } else {
            break;
          }
        }
        if (recipe.length > 0) {
          targets[name] = recipe.join(' && ');
        }
      }
    }

    return targets;
  }
}
