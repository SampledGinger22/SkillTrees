/**
 * CLAUDE.md generator with section budgets and line redistribution.
 *
 * Produces a rules-first, concise CLAUDE.md under 200 lines that configures
 * Claude Code with project-specific conventions, commands, and constraints.
 */

import type { WalkthroughResult } from '../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../prompts/discussion/types.js';
import { MARKER_START, MARKER_END } from '../merge.js';
import { generateSessionContinuitySection } from './session-continuity.js';

interface SectionBudget {
  name: string;
  maxLines: number;
  generate: () => string[];
}

/**
 * Flatten a tree of directories into a list of { path, purpose } for the top-level children.
 */
function flattenStructure(
  walkthrough: WalkthroughResult,
): Array<{ path: string; purpose: string }> {
  const entries: Array<{ path: string; purpose: string }> = [];
  const root = walkthrough.structure.tree;

  function walk(node: typeof root, depth: number): void {
    if (depth > 0 && depth <= 2) {
      entries.push({ path: node.path, purpose: node.annotation.purpose });
    }
    for (const child of node.children) {
      walk(child, depth + 1);
    }
  }

  walk(root, 0);
  return entries;
}

/**
 * Truncate an array of lines to fit within a budget, adding "..." if truncated.
 */
function truncateLines(lines: string[], max: number): string[] {
  if (lines.length <= max) return lines;
  return [...lines.slice(0, max - 1), '- ...'];
}

/**
 * Generate a CLAUDE.md string from walkthrough and discussion results.
 *
 * The output is wrapped in skilltrees markers and stays under 200 lines.
 * Sections are generated in rules-first order with fixed budgets.
 * Unused budget lines are redistributed to sections that need more.
 */
export function generateClaudeMd(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): string {
  const { stack, gitConventions, codeConventions } = walkthrough;

  // Infer project name from framework/language
  const projectName = stack.framework
    ? `${stack.framework} ${stack.language} Project`
    : `${stack.language} Project`;

  const sections: SectionBudget[] = [
    // 1. Header
    {
      name: 'header',
      maxLines: 5,
      generate: () => {
        const lines: string[] = [];
        lines.push(`# ${projectName}`);
        lines.push('');
        lines.push(
          `${stack.language}${stack.framework ? ` / ${stack.framework}` : ''}${stack.runtime ? ` on ${stack.runtime}` : ''}`,
        );
        return lines;
      },
    },

    // 2. Workflow summary
    {
      name: 'workflow',
      maxLines: 5,
      generate: () => {
        const lines: string[] = [];
        lines.push('');
        lines.push('## Workflow');
        lines.push(
          'All changes follow: understand -> validate -> implement -> verify -> deliver.',
        );
        return lines;
      },
    },

    // 3. Commands
    {
      name: 'commands',
      maxLines: 15,
      generate: () => {
        const lines: string[] = [];
        lines.push('');
        lines.push('## Commands');
        if (stack.buildCommand) lines.push(`- **Build:** \`${stack.buildCommand}\``);
        if (stack.testCommand) lines.push(`- **Test:** \`${stack.testCommand}\``);
        if (stack.lintCommand) lines.push(`- **Lint:** \`${stack.lintCommand}\``);
        if (stack.devCommand) lines.push(`- **Dev:** \`${stack.devCommand}\``);
        return lines;
      },
    },

    // 4. Conventions (code + git ENFORCED)
    {
      name: 'conventions',
      maxLines: 25,
      generate: () => {
        const lines: string[] = [];
        lines.push('');
        lines.push('## Code Conventions');
        lines.push(`- **Naming:** ${codeConventions.naming.value}`);
        lines.push(`- **Indentation:** ${codeConventions.indentation.value}`);
        lines.push(`- **Quotes:** ${codeConventions.quotes.value}`);
        if (codeConventions.importPatterns.barrelExports) {
          lines.push('- **Barrel exports:** enabled');
        }

        lines.push('');
        lines.push('## Git Conventions (ENFORCED)');
        lines.push(
          `- ALWAYS use ${gitConventions.commitFormat.description}: \`${gitConventions.commitFormat.examples[0] ?? 'type(scope): message'}\``,
        );
        lines.push(
          `- ALWAYS use branch naming pattern: \`${gitConventions.branchNaming.pattern}\` (e.g., \`${gitConventions.branchNaming.examples[0] ?? ''}\`)`,
        );
        return lines;
      },
    },

    // 5. Constraints (autonomy + compliance + tribal)
    {
      name: 'constraints',
      maxLines: 35,
      generate: () => {
        const lines: string[] = [];

        // Autonomy boundaries
        const hasShouldDo = discussion.autonomy.shouldDo.length > 0;
        const hasShouldNotDo = discussion.autonomy.shouldNotDo.length > 0;
        const hasCustomBoundaries = discussion.autonomy.customBoundaries.trim().length > 0;
        const hasTribal =
          discussion.tribal.undocumentedPatterns.trim().length > 0 ||
          discussion.tribal.gotchas.trim().length > 0;
        const hasCompliance = discussion.compliance.frameworks.length > 0;

        if (hasShouldDo || hasShouldNotDo || hasCustomBoundaries || hasTribal || hasCompliance) {
          lines.push('');
          lines.push('## Constraints');
        }

        if (hasShouldDo) {
          lines.push('');
          lines.push('**Claude SHOULD:**');
          for (const item of truncateLines(
            discussion.autonomy.shouldDo.map((s) => `- ${s}`),
            6,
          )) {
            lines.push(item);
          }
        }

        if (hasShouldNotDo) {
          lines.push('');
          lines.push('**Claude MUST NOT:**');
          for (const item of truncateLines(
            discussion.autonomy.shouldNotDo.map((s) => `- ${s}`),
            6,
          )) {
            lines.push(item);
          }
        }

        if (hasCustomBoundaries) {
          lines.push(`- Boundary: ${discussion.autonomy.customBoundaries}`);
        }

        // Tribal knowledge
        if (hasTribal) {
          lines.push('');
          lines.push('**Known Gotchas:**');
          if (discussion.tribal.undocumentedPatterns.trim()) {
            lines.push(`- ${discussion.tribal.undocumentedPatterns}`);
          }
          if (discussion.tribal.gotchas.trim()) {
            lines.push(`- ${discussion.tribal.gotchas}`);
          }
        }

        // Compliance
        if (hasCompliance) {
          lines.push('');
          lines.push(
            `**Compliance (${discussion.compliance.frameworks.join(', ')}):**`,
          );
          for (const consequence of truncateLines(
            discussion.compliance.consequences.map((c) => `- ${c}`),
            5,
          )) {
            lines.push(consequence);
          }
          if (discussion.compliance.customRequirements.trim()) {
            lines.push(`- ${discussion.compliance.customRequirements}`);
          }
        }

        return lines;
      },
    },

    // 6. Structure
    {
      name: 'structure',
      maxLines: 15,
      generate: () => {
        const dirs = flattenStructure(walkthrough);
        if (dirs.length === 0) return [];
        const lines: string[] = [];
        lines.push('');
        lines.push('## Directory Structure');
        for (const dir of truncateLines(
          dirs.map((d) => `- \`${d.path}/\` -- ${d.purpose}`),
          12,
        )) {
          lines.push(dir);
        }
        return lines;
      },
    },

    // 7. Knowledge validation (Layer 1)
    {
      name: 'knowledge',
      maxLines: 5,
      generate: () => {
        return [
          '',
          '## Knowledge Validation',
          'Before modifying code, read the relevant .claude/docs/ file for that area.',
        ];
      },
    },

    // 8. References
    {
      name: 'references',
      maxLines: 10,
      generate: () => {
        const lines: string[] = [];
        lines.push('');
        lines.push('## References');
        lines.push('- `.claude/docs/architecture/` -- Architecture and component docs');
        lines.push('- `.claude/docs/conventions/` -- Detailed convention docs');
        if (discussion.compliance.frameworks.length > 0) {
          lines.push('- `.claude/docs/compliance/` -- Compliance framework rules');
        }
        lines.push('- `.claude/rules/` -- Per-directory scoped rules');
        if (walkthrough.customSkills.length > 0) {
          for (const skill of walkthrough.customSkills) {
            lines.push(`- \`${skill}\``);
          }
        }
        return lines;
      },
    },

    // 9. Session Continuity
    {
      name: 'session-continuity',
      maxLines: 12,
      generate: () => {
        const section = generateSessionContinuitySection();
        return ['', ...section.split('\n')];
      },
    },
  ];

  // Generate all sections
  const sectionOutputs = sections.map((s) => ({
    name: s.name,
    maxLines: s.maxLines,
    lines: s.generate(),
  }));

  // Redistribute: calculate surplus from under-budget sections
  let totalSurplus = 0;
  const overBudget: Array<{ idx: number; overflow: number }> = [];

  for (let i = 0; i < sectionOutputs.length; i++) {
    const s = sectionOutputs[i];
    const diff = s.maxLines - s.lines.length;
    if (diff > 0) {
      totalSurplus += diff;
    } else if (diff < 0) {
      overBudget.push({ idx: i, overflow: -diff });
    }
  }

  // Distribute surplus proportionally to over-budget sections
  if (overBudget.length > 0 && totalSurplus > 0) {
    const totalOverflow = overBudget.reduce((sum, o) => sum + o.overflow, 0);
    for (const ob of overBudget) {
      const share = Math.floor((ob.overflow / totalOverflow) * totalSurplus);
      const newMax = sectionOutputs[ob.idx].maxLines + share;
      // Truncate if still over new budget
      if (sectionOutputs[ob.idx].lines.length > newMax) {
        sectionOutputs[ob.idx].lines = truncateLines(sectionOutputs[ob.idx].lines, newMax);
      }
    }
  }

  // Assemble final output
  const allLines: string[] = [];
  for (const s of sectionOutputs) {
    allLines.push(...s.lines);
  }

  // Hard cap at 195 content lines (+ markers = 197 max)
  const cappedLines = allLines.length > 195 ? allLines.slice(0, 195) : allLines;

  return `${MARKER_START}\n${cappedLines.join('\n')}\n${MARKER_END}`;
}
