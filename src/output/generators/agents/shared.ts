/**
 * Shared agent generation scaffold.
 *
 * Provides the AgentDefinition type and shared builder functions
 * (buildAgentFrontmatter, buildAgentFile, domainAuthoritySection,
 * budgetTierSection) that enforce consistent structure across all
 * 8 agent generators.
 */

import type { AgentName, ModelTier, ProjectType } from '../../../shared/types.js';

// Re-export GeneratedFile and shared helpers from skills for agent generators
export type { GeneratedFile } from '../skills/shared.js';
export {
  projectReferences,
  buildStackArray,
  inferProjectType,
  structuralStrategyLines,
} from '../skills/shared.js';

export interface AgentDefinition {
  name: AgentName;
  description: string;
  model: string;
  tier: ModelTier;
  tools: string[];
  disallowedTools?: string[];
  skills?: string[];
  memory?: 'project';
  stack: string[];
  projectType: ProjectType;
  requires: string[];
}

export const MODEL_TIER_MAP: Record<ModelTier, string> = {
  quality: 'opus',
  balanced: 'sonnet',
  budget: 'haiku',
};

/**
 * Build YAML frontmatter for an agent file.
 *
 * CRITICAL: `tools` field uses comma-separated string format per Claude Code
 * convention (e.g., `tools: Read, Glob, Grep`) NOT array syntax.
 */
export function buildAgentFrontmatter(def: AgentDefinition): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push(`name: st-${def.name}`);
  lines.push(`description: ${def.description}`);
  lines.push(`model: ${def.model}`);
  lines.push(`tools: ${def.tools.join(', ')}`);

  if (def.disallowedTools && def.disallowedTools.length > 0) {
    lines.push(`disallowedTools: ${def.disallowedTools.join(', ')}`);
  }

  if (def.skills && def.skills.length > 0) {
    lines.push('skills:');
    for (const skill of def.skills) {
      lines.push(`  - ${skill}`);
    }
  }

  if (def.memory) {
    lines.push(`memory: ${def.memory}`);
  }

  // Custom SkillTrees metadata
  lines.push('generated-by: skilltrees');
  lines.push(`generated-at: ${new Date().toISOString().split('T')[0]}`);
  lines.push(`stack: [${def.stack.join(', ')}]`);
  lines.push(`project-type: ${def.projectType}`);
  lines.push(`requires: [${def.requires.join(', ')}]`);
  lines.push(`tier: ${def.tier}`);
  lines.push('---');
  return lines.join('\n');
}

/**
 * Build a complete agent file: frontmatter + blank line separator + body.
 */
export function buildAgentFile(def: AgentDefinition, body: string): string {
  return `${buildAgentFrontmatter(def)}\n\n${body}`;
}

/**
 * Generate "## Authority & Boundaries" markdown section for an agent.
 *
 * Each agent gets its specific domain description, shared ground truth rules,
 * and cross-domain deferral instruction.
 */
export function domainAuthoritySection(agentName: AgentName): string {
  const domains: Record<AgentName, string> = {
    'engineer':
      'Implementation approach, architecture decisions, code quality. You have final say on HOW to implement.',
    'tester':
      'Test strategy, coverage requirements, test quality. You decide what tests are needed.',
    'qa':
      'Acceptance criteria, edge case validation, regression checking. You decide if requirements are met.',
    'security':
      'Security decisions, vulnerability assessment, compliance checks. You have final say on security.',
    'tpm':
      'Priority assessment, scope tracking, scheduling. You decide what gets done when.',
    'support':
      'Issue triage, reproduction steps, user communication. You decide issue priority from user perspective.',
    'pr-reviewer':
      'Code review standards, convention adherence, cross-file impact. You decide if code meets standards.',
    'adversarial':
      'Finding flaws, edge cases, failure modes. You decide if implementation is robust enough.',
    'pr-feedback':
      'PR review comment resolution, code fix implementation. You address reviewer feedback and push fixes.',
  };

  const lines: string[] = [];
  lines.push('## Authority & Boundaries');
  lines.push('');
  lines.push('### Your Domain');
  lines.push(domains[agentName]);
  lines.push('');
  lines.push('### Shared Ground Truth');
  lines.push('- ALWAYS defer to CLAUDE.md and `.claude/docs/` for project rules');
  lines.push('- NEVER contradict established conventions');
  lines.push('- When you find issues outside your domain, NOTE them and tag the relevant agent');
  lines.push('- Do NOT act on issues outside your domain');
  lines.push('');
  return lines.join('\n');
}

/**
 * Generate an explicitly numbered steps section for budget-tier agents.
 * Used by TPM and Support generators to compensate for lighter model reasoning.
 */
export function budgetTierSection(title: string, items: string[]): string {
  const lines: string[] = [];
  lines.push(`## ${title}`);
  lines.push('');
  lines.push('Follow these steps IN ORDER. Do NOT skip steps.');
  lines.push('');
  for (let i = 0; i < items.length; i++) {
    lines.push(`${i + 1}. ${items[i]}`);
  }
  lines.push('');
  return lines.join('\n');
}
