/**
 * Shared best-practices generation types and builders.
 *
 * Provides BestPracticesTier interface, frontmatter builder, and the
 * buildBestPracticesFile function that enforces tiered line budgets.
 */

export interface BestPracticesTier {
  coreRules: string[];
  thisProject: string[];
  extendedGuidance: string[];
}

/**
 * Truncate lines array to a max length.
 * If lines exceed max, truncate and append "..." indicator.
 */
export function truncateTier(lines: string[], max: number): string[] {
  if (lines.length <= max) return lines;
  return [...lines.slice(0, max - 1), '...'];
}

/**
 * Build YAML frontmatter for a best-practices file.
 */
export function buildBpFrontmatter(tech: string): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push('generated-by: skilltrees');
  lines.push(`generated-at: ${new Date().toISOString().split('T')[0]}`);
  lines.push(`technology: ${tech}`);
  lines.push('---');
  return lines.join('\n');
}

/**
 * Build a full best-practices markdown file with frontmatter and 3 tiered sections.
 *
 * Line budgets: Core Rules max 20, This Project max 15, Extended Guidance max 80.
 */
export function buildBestPracticesFile(tech: string, tiers: BestPracticesTier): string {
  const lines: string[] = [];

  lines.push(buildBpFrontmatter(tech));
  lines.push('');
  lines.push(`# ${tech} Best Practices`);
  lines.push('');

  // Core Rules (max 20 lines)
  lines.push('## Core Rules');
  lines.push('');
  const coreLines = truncateTier(
    tiers.coreRules.map((r) => `- ${r}`),
    20,
  );
  lines.push(...coreLines);
  lines.push('');

  // This Project (max 15 lines)
  lines.push('## This Project');
  lines.push('');
  const projectLines = truncateTier(
    tiers.thisProject.map((r) => `- ${r}`),
    15,
  );
  lines.push(...projectLines);
  lines.push('');

  // Extended Guidance (max 80 lines)
  lines.push('## Extended Guidance');
  lines.push('');
  const extLines = truncateTier(
    tiers.extendedGuidance.map((r) => `- ${r}`),
    80,
  );
  lines.push(...extLines);
  lines.push('');

  return lines.join('\n');
}
