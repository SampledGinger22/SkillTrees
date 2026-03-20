import { join } from 'node:path';
import type { Confidence, ScanCategory, ProjectType } from '../../shared/types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { Scanner, ScanResult } from '../types.js';
import { readFileContent } from '../../shared/fs.js';

export interface PresetResult {
  projectType: ProjectType;
  emphasis: Record<string, number>;
}

const UI_FRAMEWORKS = [
  'next',
  'nuxt',
  '@sveltejs/kit',
  '@remix-run/node',
  '@remix-run/react',
  '@angular/core',
  'vue',
  'react',
  'svelte',
];
const API_FRAMEWORKS = [
  'express',
  'fastify',
  'hono',
  'koa',
  '@nestjs/core',
  'flask',
  'django',
  'spring-boot',
];
const CLI_INDICATORS = [
  'commander',
  'yargs',
  'inquirer',
  'oclif',
  'clipanion',
  'meow',
  '@clack/prompts',
  'vorpal',
];
const DATA_INDICATORS = ['pandas', 'spark', 'dbt', 'apache-beam', 'airflow', 'prefect', 'dagster'];

const EMPHASIS_PRESETS: Record<ProjectType, Record<string, number>> = {
  'ui-app': { testing: 8, security: 7, performance: 9, accessibility: 9, ux: 10 },
  api: { testing: 9, security: 10, performance: 8, reliability: 9, documentation: 7 },
  cli: { testing: 8, security: 6, ux: 8, documentation: 9, error_handling: 9 },
  'data-pipeline': { testing: 9, reliability: 10, performance: 9, monitoring: 8, documentation: 7 },
  library: { testing: 10, documentation: 10, api_design: 9, compatibility: 8, performance: 7 },
  monorepo: { testing: 8, structure: 9, ci_cd: 9, documentation: 8, consistency: 9 },
  unknown: { testing: 7, security: 7, documentation: 7, performance: 7, reliability: 7 },
};

export class PresetScanner implements Scanner<PresetResult> {
  name = 'preset-classifier';
  category: ScanCategory = 'presets';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(repoRoot: string, _context: ScanContext): Promise<ScanResult<PresetResult>> {
    const warnings: string[] = [];

    // Try to read package.json for Node.js classification
    let pkg: Record<string, unknown> | null = null;
    try {
      const content = await readFileContent(join(repoRoot, 'package.json'));
      if (content) {
        pkg = JSON.parse(content);
      }
    } catch {
      // Not a Node.js project or invalid JSON
    }

    const projectType = this.classify(pkg, warnings);
    const confidence: Confidence = projectType === 'unknown' ? 'MEDIUM' : 'HIGH';

    return {
      data: {
        projectType,
        emphasis: EMPHASIS_PRESETS[projectType],
      },
      confidence,
      warnings,
      errors: [],
    };
  }

  private classify(pkg: Record<string, unknown> | null, _warnings: string[]): ProjectType {
    if (!pkg) return 'unknown';

    const deps = (pkg['dependencies'] ?? {}) as Record<string, string>;
    const devDeps = (pkg['devDependencies'] ?? {}) as Record<string, string>;
    const allDeps = { ...deps, ...devDeps };
    const allDepNames = Object.keys(allDeps);

    // Check monorepo first (workspaces override other classifications)
    if (pkg['workspaces'] || allDeps['lerna']) {
      return 'monorepo';
    }

    // Check CLI (bin field is strong indicator)
    if (pkg['bin'] || allDepNames.some((d) => CLI_INDICATORS.includes(d))) {
      // Only classify as CLI if there's a bin field or CLI-specific deps
      // but not if there's also a UI framework (could be a dev tool)
      const hasUI = allDepNames.some((d) => UI_FRAMEWORKS.includes(d));
      if (!hasUI || pkg['bin']) {
        return 'cli';
      }
    }

    // Check UI frameworks
    if (allDepNames.some((d) => UI_FRAMEWORKS.includes(d))) {
      // Check if it's really a UI app vs an API that happens to have react
      const hasApi = allDepNames.some((d) => API_FRAMEWORKS.includes(d));
      // Full-stack frameworks like Next.js count as UI
      if (
        allDeps['next'] ||
        allDeps['nuxt'] ||
        allDeps['@sveltejs/kit'] ||
        allDeps['@remix-run/node']
      ) {
        return 'ui-app';
      }
      if (!hasApi) return 'ui-app';
    }

    // Check API frameworks
    if (allDepNames.some((d) => API_FRAMEWORKS.includes(d))) {
      return 'api';
    }

    // Check data pipeline
    if (allDepNames.some((d) => DATA_INDICATORS.includes(d))) {
      return 'data-pipeline';
    }

    // Check if it's a library (has main/exports, no app entry patterns)
    if (pkg['main'] || pkg['exports'] || pkg['module']) {
      return 'library';
    }

    return 'unknown';
  }
}
