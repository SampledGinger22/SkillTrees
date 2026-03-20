/**
 * Reference docs generator for .claude/docs/ directory.
 *
 * Produces topic-organized reference files using file:line pointers
 * to actual code -- never copies content. Topics: architecture,
 * conventions, compliance, workflows.
 */

import type { WalkthroughResult } from '../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../prompts/discussion/types.js';
import type { TreeNode } from '../../scanners/structure/tree.js';

interface GeneratedFile {
  path: string;
  content: string;
}

/**
 * Collect annotated directories from the structure tree (depth 1-2).
 */
function collectDirectories(
  tree: TreeNode,
): Array<{ path: string; purpose: string; extensions: string[]; fileCount: number }> {
  const dirs: Array<{ path: string; purpose: string; extensions: string[]; fileCount: number }> =
    [];

  function walk(node: TreeNode, depth: number): void {
    if (depth > 0 && depth <= 2 && node.annotation.purpose !== 'Application source code') {
      dirs.push({
        path: node.path,
        purpose: node.annotation.purpose,
        extensions: node.primaryExtensions,
        fileCount: node.fileCount,
      });
    }
    for (const child of node.children) {
      walk(child, depth + 1);
    }
  }

  walk(tree, 0);
  return dirs;
}

/**
 * Generate reference doc files for .claude/docs/ from walkthrough and discussion results.
 *
 * Returns an array of { path, content } tuples. Only creates files for categories
 * that have content. Uses file:line pointer format, never copies code.
 */
export function generateReferenceDocs(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const files: GeneratedFile[] = [];

  // --- Architecture docs ---
  const dirs = collectDirectories(walkthrough.structure.tree);
  for (const dir of dirs) {
    const lines: string[] = [];
    lines.push(`# ${dir.purpose}`);
    lines.push('');
    lines.push(`**Directory:** \`${dir.path}/\``);
    lines.push(`**Files:** ${dir.fileCount} (${dir.extensions.join(', ')})`);
    lines.push('');
    lines.push('## Key Files');
    lines.push('');
    // Use pointer format referencing the directory
    lines.push(`see ${dir.path}/ for implementation details`);
    lines.push('');
    lines.push('## Purpose');
    lines.push('');
    lines.push(dir.purpose);

    const safeName = dir.path.replace(/\//g, '-').replace(/^-/, '');
    files.push({
      path: `.claude/docs/architecture/${safeName}.md`,
      content: lines.join('\n'),
    });
  }

  // --- Conventions docs ---
  // Git conventions
  const { gitConventions, codeConventions } = walkthrough;
  const gitLines: string[] = [];
  gitLines.push('# Git Conventions');
  gitLines.push('');
  gitLines.push('## Commit Format');
  gitLines.push('');
  gitLines.push(`**Pattern:** ${gitConventions.commitFormat.pattern}`);
  gitLines.push(`**Description:** ${gitConventions.commitFormat.description}`);
  gitLines.push('');
  gitLines.push('**Examples:**');
  for (const ex of gitConventions.commitFormat.examples) {
    gitLines.push(`- \`${ex}\``);
  }
  if (gitConventions.commitFormat.regex) {
    gitLines.push('');
    gitLines.push(`**Regex:** \`${gitConventions.commitFormat.regex}\``);
  }
  gitLines.push('');
  gitLines.push('## Branch Naming');
  gitLines.push('');
  gitLines.push(`**Pattern:** ${gitConventions.branchNaming.pattern}`);
  gitLines.push(`**Description:** ${gitConventions.branchNaming.description}`);
  gitLines.push('');
  gitLines.push('**Examples:**');
  for (const ex of gitConventions.branchNaming.examples) {
    gitLines.push(`- \`${ex}\``);
  }

  files.push({
    path: '.claude/docs/conventions/git.md',
    content: gitLines.join('\n'),
  });

  // Code style conventions
  const codeLines: string[] = [];
  codeLines.push('# Code Style Conventions');
  codeLines.push('');
  codeLines.push(
    `- **Naming:** ${codeConventions.naming.value} (confidence: ${codeConventions.naming.confidence})`,
  );
  codeLines.push(
    `- **Indentation:** ${codeConventions.indentation.value} (confidence: ${codeConventions.indentation.confidence})`,
  );
  codeLines.push(
    `- **Quotes:** ${codeConventions.quotes.value} (confidence: ${codeConventions.quotes.confidence})`,
  );
  if (codeConventions.importPatterns.barrelExports) {
    codeLines.push('- **Barrel exports:** enabled');
  }
  if (codeConventions.importPatterns.pathAliases) {
    codeLines.push(
      `- **Path aliases:** ${codeConventions.importPatterns.pathAliases.value} (${codeConventions.importPatterns.pathAliases.adoptionRate}% adoption)`,
    );
  }
  if (codeConventions.configFilesUsed.length > 0) {
    codeLines.push('');
    codeLines.push('## Config Files');
    codeLines.push('');
    for (const cfg of codeConventions.configFilesUsed) {
      codeLines.push(`see ${cfg} for detailed configuration`);
    }
  }

  files.push({
    path: '.claude/docs/conventions/code-style.md',
    content: codeLines.join('\n'),
  });

  // --- Compliance docs ---
  if (discussion.compliance.frameworks.length > 0) {
    for (const framework of discussion.compliance.frameworks) {
      const compLines: string[] = [];
      compLines.push(`# ${framework} Compliance`);
      compLines.push('');

      // Find consequences for this framework
      const relevant = discussion.compliance.consequences.filter((c) =>
        c.toLowerCase().includes(framework.toLowerCase()),
      );
      if (relevant.length > 0) {
        compLines.push('## Rules');
        compLines.push('');
        for (const rule of relevant) {
          compLines.push(`- ${rule}`);
        }
      }

      if (discussion.compliance.customRequirements.trim()) {
        compLines.push('');
        compLines.push('## Custom Requirements');
        compLines.push('');
        compLines.push(discussion.compliance.customRequirements);
      }

      const safeName = framework.toLowerCase().replace(/[^a-z0-9]/g, '-');
      files.push({
        path: `.claude/docs/compliance/${safeName}.md`,
        content: compLines.join('\n'),
      });
    }
  }

  // --- Integration setup docs ---
  if (discussion.integrations) {
    const intg = discussion.integrations;
    const hasNonNone =
      intg.gitPlatform !== 'none' || intg.ticketingSystem !== 'none' || intg.reviewTools.length > 0;

    if (hasNonNone) {
      const intgLines: string[] = [];
      intgLines.push('# Integration Setup');
      intgLines.push('');
      intgLines.push('Configured MCP servers and integration details for this project.');
      intgLines.push('');

      if (intg.gitPlatform === 'github') {
        intgLines.push('## GitHub MCP');
        intgLines.push('- Server: github');
        intgLines.push('- Authentication: OAuth via `/mcp` command');
        intgLines.push('- Capabilities: PR management, issue tracking, branch operations');
        intgLines.push('');
      } else if (intg.gitPlatform === 'gitlab') {
        intgLines.push('## GitLab MCP');
        intgLines.push('- Server: gitlab');
        intgLines.push('- Authentication: Personal access token via `GITLAB_TOKEN` env var');
        intgLines.push(
          '- Capabilities: Merge request management, issue tracking, branch operations',
        );
        intgLines.push('');
      } else if (intg.gitPlatform === 'bitbucket') {
        intgLines.push('## Bitbucket MCP');
        intgLines.push('- Server: bitbucket');
        intgLines.push('- Authentication: App password via `BITBUCKET_TOKEN` env var');
        intgLines.push('- Capabilities: PR management, issue tracking');
        intgLines.push('');
      }

      if (intg.ticketingSystem === 'jira') {
        intgLines.push('## Jira MCP');
        intgLines.push('- Server: atlassian');
        intgLines.push('- Authentication: API token via `JIRA_API_TOKEN` env var');
        intgLines.push('- Capabilities: Issue management, ticket transitions, comments');
        intgLines.push('');
      } else if (intg.ticketingSystem === 'linear') {
        intgLines.push('## Linear MCP');
        intgLines.push('- Server: linear');
        intgLines.push('- Authentication: API key via `LINEAR_API_KEY` env var');
        intgLines.push('- Capabilities: Issue management, cycle tracking, comments');
        intgLines.push('');
      }

      files.push({
        path: '.claude/docs/integrations/setup.md',
        content: intgLines.join('\n'),
      });
    }
  }

  // Filter out any files that would be empty
  return files.filter((f) => f.content.trim().length > 0);
}
