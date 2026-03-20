/**
 * Best-practices document generator.
 *
 * Detects applicable technologies from walkthrough stack data,
 * generates per-tech best-practices files with tiered sections,
 * and produces an index.md linking all generated files.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import type { GeneratedFile } from '../skills/shared.js';
import { type BestPracticesTier, buildBestPracticesFile, buildBpFrontmatter } from './shared.js';
import { typescriptTemplate } from './templates/typescript.js';
import { reactTemplate } from './templates/react.js';
import { nodeTemplate } from './templates/node.js';
import { pythonTemplate } from './templates/python.js';
import { genericTemplate } from './templates/generic.js';

type TechDetector = (walkthrough: WalkthroughResult) => boolean;
type TechTemplate = (
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
) => BestPracticesTier;

interface TechEntry {
  detect: TechDetector;
  template: TechTemplate;
}

/**
 * Technology detectors -- map tech names to detection logic + template function.
 */
const TECH_ENTRIES: Record<string, TechEntry> = {
  typescript: {
    detect: (wt) => {
      const lang = (wt.stack.language ?? '').toLowerCase();
      return lang.includes('typescript');
    },
    template: typescriptTemplate,
  },
  react: {
    detect: (wt) => {
      const framework = (wt.stack.framework ?? '').toLowerCase();
      return framework.includes('react');
    },
    template: reactTemplate,
  },
  node: {
    detect: (wt) => {
      const runtime = (wt.stack.runtime ?? '').toLowerCase();
      return runtime.includes('node');
    },
    template: nodeTemplate,
  },
  python: {
    detect: (wt) => {
      const lang = (wt.stack.language ?? '').toLowerCase();
      return lang.includes('python');
    },
    template: pythonTemplate,
  },
};

/**
 * Generate best-practices files for all detected technologies.
 *
 * Returns a GeneratedFile[] containing per-tech markdown files
 * plus an index.md linking to all of them.
 */
export function generateBestPractices(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const techFileNames: string[] = [];

  // Generate files for each detected technology
  for (const [techName, entry] of Object.entries(TECH_ENTRIES)) {
    if (entry.detect(walkthrough)) {
      const tiers = entry.template(walkthrough, discussion);
      const content = buildBestPracticesFile(techName, tiers);
      const fileName = `${techName}.md`;
      techFileNames.push(fileName);
      files.push({
        path: `.claude/docs/best-practices/${fileName}`,
        content,
        description: `${techName} best practices`,
      });
    }
  }

  // If no specific techs detected, generate generic
  if (techFileNames.length === 0) {
    const tiers = genericTemplate(walkthrough, discussion);
    const content = buildBestPracticesFile('generic', tiers);
    techFileNames.push('generic.md');
    files.push({
      path: '.claude/docs/best-practices/generic.md',
      content,
      description: 'Generic best practices',
    });
  }

  // Generate index.md
  const indexContent = generateBestPracticesIndex(techFileNames);
  files.push({
    path: '.claude/docs/best-practices/index.md',
    content: indexContent,
    description: 'Best practices index',
  });

  return files;
}

/**
 * Generate the index.md file that links to all generated tech files.
 */
function generateBestPracticesIndex(techFiles: string[]): string {
  const lines: string[] = [];
  lines.push(buildBpFrontmatter('index'));
  lines.push('');
  lines.push('# Best Practices');
  lines.push('');
  lines.push('Generated best-practices documents for this project:');
  lines.push('');
  for (const file of techFiles) {
    const tech = file.replace('.md', '');
    lines.push(`- [${tech}](./${file})`);
  }
  lines.push('');
  return lines.join('\n');
}
