/**
 * Journal command handler.
 *
 * Displays the decision log from .claude/decisions/ directory.
 * Parses YAML frontmatter from each .md file and renders a summary table.
 * Non-interactive -- prints output and returns.
 */

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pc from 'picocolors';

interface DecisionEntry {
  id: string;
  title: string;
  status: string;
  date: string;
  domain: string;
}

/**
 * Parse YAML frontmatter from a markdown string.
 * Returns key-value pairs from between --- delimiters.
 */
function parseFrontmatter(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return result;

  for (const line of match[1].split('\n')) {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const key = line.substring(0, colonIdx).trim();
      const value = line.substring(colonIdx + 1).trim();
      result[key] = value;
    }
  }
  return result;
}

/**
 * Display decision journal from .claude/decisions/ directory.
 */
export async function journalCommand(repoRoot: string): Promise<void> {
  const decisionsDir = join(repoRoot, '.claude', 'decisions');

  let files: string[];
  try {
    files = await readdir(decisionsDir);
  } catch {
    console.log('No decisions recorded. Template available at .claude/decisions/TEMPLATE.md');
    return;
  }

  // Filter to .md files excluding TEMPLATE.md
  const mdFiles = files.filter(
    (f) => f.endsWith('.md') && f !== 'TEMPLATE.md',
  );

  if (mdFiles.length === 0) {
    console.log('No decisions recorded. Template available at .claude/decisions/TEMPLATE.md');
    return;
  }

  // Parse each file
  const entries: DecisionEntry[] = [];
  for (const file of mdFiles) {
    const content = await readFile(join(decisionsDir, file), 'utf-8');
    const fm = parseFrontmatter(content);
    entries.push({
      id: fm['id'] ?? file.replace('.md', ''),
      title: fm['title'] ?? 'Untitled',
      status: fm['status'] ?? 'unknown',
      date: fm['date'] ?? '',
      domain: fm['domain'] ?? '',
    });
  }

  // Sort by date descending
  entries.sort((a, b) => b.date.localeCompare(a.date));

  // Show last 10
  const display = entries.slice(0, 10);

  console.log(pc.cyan('Decision Journal'));
  console.log('');
  console.log(
    `${'ID'.padEnd(12)} ${'Title'.padEnd(30)} ${'Status'.padEnd(12)} ${'Date'.padEnd(12)} Domain`,
  );
  console.log('-'.repeat(78));

  for (const entry of display) {
    console.log(
      `${entry.id.padEnd(12)} ${entry.title.substring(0, 28).padEnd(30)} ${entry.status.padEnd(12)} ${entry.date.padEnd(12)} ${entry.domain}`,
    );
  }

  if (entries.length > 10) {
    console.log(`\n... and ${entries.length - 10} more decisions`);
  }
}
