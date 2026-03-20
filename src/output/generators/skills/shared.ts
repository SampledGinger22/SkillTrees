/**
 * Shared skill generation scaffold.
 *
 * Provides the SkillDefinition type and shared builder functions
 * (buildFrontmatter, buildSkillFile, buildRunbook) that enforce
 * consistent structure across all 8 skill generators.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import type { ProjectType, SkillName } from '../../../shared/types.js';

export interface SkillPhase {
  name: string;
  goal: string;
  instructions: string[];
  successCriteria: string[];
  gateAfter?: boolean;
}

export interface SkillDefinition {
  name: SkillName;
  description: string;
  phases: SkillPhase[];
  gateCount: number;
  projectType: ProjectType;
  stack: string[];
  requires: string[];
  knowledgeValidation: string[];
}

export interface GeneratedFile {
  path: string;
  content: string;
  description: string;
}

/**
 * Build YAML frontmatter with all 10 required fields.
 */
export function buildFrontmatter(def: SkillDefinition): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push(`name: ${def.name}`);
  lines.push(`description: ${def.description}`);
  lines.push('version: 1.0.0');
  lines.push('generated-by: skilltrees');
  lines.push(`generated-at: ${new Date().toISOString().split('T')[0]}`);
  lines.push(`stack: [${def.stack.join(', ')}]`);
  lines.push(`project-type: ${def.projectType}`);
  lines.push(`requires: [${def.requires.join(', ')}]`);
  lines.push(`phase-count: ${def.phases.length}`);
  lines.push(`gate-count: ${def.gateCount}`);
  lines.push('---');
  return lines.join('\n');
}

/**
 * Build a full SKILL.md from a SkillDefinition.
 *
 * Includes frontmatter, title, description, "Before You Begin" knowledge
 * validation section, all phases with instructions/success criteria, and
 * CHECKPOINT markers after phases where gateAfter=true.
 *
 * Throws if the count of phases with gateAfter===true does not equal def.gateCount.
 */
export function buildSkillFile(def: SkillDefinition): string {
  const actualGates = def.phases.filter((p) => p.gateAfter === true).length;
  if (actualGates !== def.gateCount) {
    throw new Error(
      `Gate count mismatch for skill "${def.name}": ` +
        `expected ${def.gateCount} gates but found ${actualGates} phases with gateAfter=true`,
    );
  }

  const lines: string[] = [];
  lines.push(buildFrontmatter(def));
  lines.push('');
  lines.push(`# /st:${def.name}`);
  lines.push('');
  lines.push(def.description);
  lines.push('');

  // Knowledge validation step
  lines.push('## Before You Begin');
  lines.push('');
  for (let i = 0; i < def.knowledgeValidation.length; i++) {
    lines.push(`${i + 1}. Read \`${def.knowledgeValidation[i]}\`. State what you learned.`);
  }
  lines.push('');

  // Phases
  for (const phase of def.phases) {
    lines.push(`## Phase: ${phase.name}`);
    lines.push(`**Goal:** ${phase.goal}`);
    lines.push('');
    for (const instruction of phase.instructions) {
      lines.push(`- ${instruction}`);
    }
    lines.push('');
    lines.push('**Success criteria:**');
    for (const criterion of phase.successCriteria) {
      lines.push(`- ${criterion}`);
    }
    if (phase.gateAfter) {
      lines.push('');
      lines.push('> **CHECKPOINT** -- Review the above before proceeding.');
    }
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Build a full RUNBOOK.md from a SkillDefinition.
 *
 * Includes same frontmatter, Runbook title, TL;DR section
 * (what/when/inputs/outputs), and detailed phase-by-phase breakdown.
 */
export function buildRunbook(def: SkillDefinition): string {
  const lines: string[] = [];
  lines.push(buildFrontmatter(def));
  lines.push('');
  lines.push(`# /st:${def.name} Runbook`);
  lines.push('');
  lines.push(def.description);
  lines.push('');

  // TL;DR section
  lines.push('## TL;DR');
  lines.push('');
  lines.push(`**What it does:** ${def.description}`);
  lines.push(`**When to use:** When you need to ${def.name.replace(/-/g, ' ')}`);
  lines.push(`**Expected inputs:** Context about the task, relevant file paths`);
  lines.push(`**Expected outputs:** Completed ${def.name.replace(/-/g, ' ')} with verification`);
  lines.push('');

  // Detailed Process section
  lines.push('## Detailed Process');
  lines.push('');
  for (let i = 0; i < def.phases.length; i++) {
    const phase = def.phases[i];
    lines.push(`### ${i + 1}. ${phase.name}`);
    lines.push('');
    lines.push(`**Goal:** ${phase.goal}`);
    lines.push('');
    lines.push('**Instructions:**');
    for (const instruction of phase.instructions) {
      lines.push(`- ${instruction}`);
    }
    lines.push('');
    lines.push('**Success criteria:**');
    for (const criterion of phase.successCriteria) {
      lines.push(`- ${criterion}`);
    }
    if (phase.gateAfter) {
      lines.push('');
      lines.push(`> Gate: Pause for review before proceeding to the next phase.`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Extract project-specific references from walkthrough for injection into skills.
 * Returns empty strings for missing values.
 */
export function projectReferences(walkthrough: WalkthroughResult): Record<string, string> {
  return {
    testCommand: walkthrough.stack.testCommand ?? '',
    lintCommand: walkthrough.stack.lintCommand ?? '',
    buildCommand: walkthrough.stack.buildCommand ?? '',
    naming: walkthrough.codeConventions.naming.value ?? '',
    quotes: walkthrough.codeConventions.quotes.value ?? '',
    commitFormat: walkthrough.gitConventions.commitFormat.pattern ?? '',
    branchNaming: walkthrough.gitConventions.branchNaming.pattern ?? '',
  };
}

/**
 * Return instruction lines referencing ONLY adopted patterns and user-opted-in principles.
 *
 * Per CONTEXT.md: "Only enforces observed and approved patterns."
 * Well-known principles (SOLID, DRY, etc.) are included only if user opted in during discussion.
 */
export function structuralStrategyLines(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): string[] {
  const lines: string[] = [];

  // Include adopted patterns from scan
  const adoptedPatterns = walkthrough.patterns.adopted ?? [];
  for (const pattern of adoptedPatterns) {
    lines.push(
      `- Follow the **${pattern.name}** pattern (${pattern.description}) -- ` +
        `adopted at ${Math.round(pattern.adoptionRate * 100)}% adoption rate`,
    );
  }

  // Include user-opted-in well-known principles from discussion
  const conventions = discussion.conventions.additionalConventions ?? '';
  const wellKnown = ['SOLID', 'DRY', 'KISS', 'YAGNI', 'Separation of Concerns', 'Atomic Design'];
  for (const principle of wellKnown) {
    if (conventions.toLowerCase().includes(principle.toLowerCase())) {
      lines.push(`- Apply **${principle}** principles as confirmed during project setup`);
    }
  }

  return lines;
}

/**
 * Extract [language, framework, runtime] as lowercase array, filtering out empty/undefined values.
 */
export function buildStackArray(walkthrough: WalkthroughResult): string[] {
  const parts = [
    walkthrough.stack.language,
    walkthrough.stack.framework,
    walkthrough.stack.runtime,
  ];
  return parts.filter((p): p is string => !!p).map((p) => p.toLowerCase());
}

/**
 * Infer ProjectType from walkthrough stack data.
 * Returns the explicit projectType if set, otherwise uses heuristics on framework name.
 */
export function inferProjectType(walkthrough: WalkthroughResult): ProjectType {
  // If stack already has projectType, use it
  if (walkthrough.stack.projectType) {
    return walkthrough.stack.projectType;
  }

  const framework = (walkthrough.stack.framework ?? '').toLowerCase();

  // API frameworks
  if (/express|fastify|koa|hapi|nest|django|flask|rails|spring|gin|fiber/.test(framework)) {
    return 'api';
  }

  // UI frameworks
  if (/react|vue|angular|next|nuxt|svelte|solid|remix|gatsby/.test(framework)) {
    return 'ui-app';
  }

  // CLI frameworks
  if (/commander|yargs|oclif|cliffy|click|typer|cobra/.test(framework)) {
    return 'cli';
  }

  return 'unknown';
}
