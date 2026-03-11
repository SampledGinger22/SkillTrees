# Phase 3: Skill Generation - Research

**Researched:** 2026-03-11
**Domain:** TypeScript code generation -- markdown skill files, runbooks, and best-practices documents from scan/discussion data
**Confidence:** HIGH

## Summary

Phase 3 generates 8 project-specific skill files (/fix-bug, /add-feature, /add-integration, /create-pr, /review-pr, /document-changes, /spec, /health), each with a collocated RUNBOOK.md, plus per-technology best-practices documents. All artifacts include YAML frontmatter for machine tracking. The codebase already has well-established patterns for this work: the line-builder pattern (`string[] -> join('\n')`), the `GeneratedFile { path, content }` accumulator, the `generateXXX(walkthrough, discussion) -> GeneratedFile[]` pure function signature, and YAML frontmatter between `---` markers.

The core challenge is not technical complexity but **structural consistency across 8 skills** that must all follow the same phase-based workflow pattern (Understand -> Plan -> Implement -> Verify -> Deliver) while being meaningfully different in their specific instructions, gate counts, and project-specific references. The existing `cleanup-skill.ts` and `scoped-rules.ts` provide the template for how to structure generators, but Phase 3 needs a more systematic approach due to the volume (8 skills x SKILL.md + RUNBOOK.md = 16 files minimum, plus best-practices docs).

**Primary recommendation:** Use a registry-based generator dispatch pattern (like `scoped-rules.ts` RULE_GENERATORS map) with a shared skill scaffold function that enforces consistent frontmatter, phase structure, and gate placement -- then per-skill customization functions that provide the unique content for each skill.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Phase-based with mandatory gates (Option C hybrid)** -- Each skill has 4-5 workflow phases (Understand -> Plan -> Implement -> Verify -> Deliver) with success criteria per phase
- **No micro-step scripting** -- Define the what and why, provide constraints, let Claude determine the how within each phase
- **Mandatory gates are the only hard checkpoints** -- Everything else is flexible
- **Reference material in supporting files** -- SKILL.md stays lean, detail goes in RUNBOOK.md and `.claude/docs/` references
- **Gate count matched to skill risk level:** 0 gates (health), 1 gate (create-pr, review-pr, spec), 2 gates (fix-bug, add-feature, document-changes), 3 gates (add-integration)
- **Persistent trust level** stored in `.claude/skilltrees-state.json`, defaults to interactive
- **Per-invocation override** via `--auto` or `--interactive` flag
- **Interactive gate prompt:** Proceed / Abort / free-text input
- **First gate includes auto reminder:** "Tip: use --auto to skip checkpoints"
- **Auto mode skips all gates**
- **Dual-purpose runbooks** collocated at `skills/st-{name}/RUNBOOK.md` with TL;DR + detailed breakdown
- **Per-tech best-practices files with index** at `.claude/docs/best-practices/index.md`, one file per detected technology
- **Best-practices tiered sections:** Core Rules (15-20 lines), This Project (10-15 lines), Extended Guidance (50-80 lines)
- **Refresh on re-run** -- regenerate from fresh scan data, prompt only if scan data changed
- **YAML frontmatter** on all generated skill artifacts with specified fields (name, description, version, generated-by, generated-at, stack, project-type, requires, phase-count, gate-count)
- **User chooses which skills to generate** via multiselect with smart defaults by project type
- **Health skill is a full audit tool** checking all SkillTrees-generated files, pattern violations, proposing Jira tickets
- **Only enforces observed and approved patterns** -- no generic SOLID enforcement; suggests well-known principles for opt-in if not found in scan
- **Skills are the primary knowledge validation mechanism** -- each skill starts with "Read relevant .claude/docs/ files. State what you learned."

### Claude's Discretion
- Exact wording and structure of each skill's phase instructions
- How to map scan results to skill-specific references
- Internal generator implementation details
- How many phases per skill (4-5 range, exact count per skill is flexible)
- RUNBOOK.md section structure beyond TL;DR + detailed breakdown
- How to present the skill selection multiselect UX

### Deferred Ideas (OUT OF SCOPE)
- Configurable skill prefix (future enhancement)
- Agent configs that reference skills (Phase 4)
- Adversarial review agent (Phase 4)
- Convergence criteria (Phase 4 METH-03)
- Feedback routing (Phase 4 METH-04)
- Hook-based auto-refresh of best practices (Phase 5)
- Health skill expansion: MCP connection checks (Phase 6)
- Health skill expansion: agent consistency checks (Phase 4)
- Deep analysis maps (Phase 5)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| SKIL-01 | /fix-bug skill: analysis, validation, root cause, existing solution search, implementation, testing, documentation | Generator with 5 phases, 2 gates; references test framework and file paths from scan |
| SKIL-02 | /add-feature skill: spec, design, implementation, testing, documentation, PR creation | Generator with 5 phases, 2 gates; references architecture docs and conventions |
| SKIL-03 | /add-integration skill: discovery, contract, implementation, error handling, testing | Generator with 5 phases, 3 gates; highest gate count due to external dependency risk |
| SKIL-04 | /create-pr skill: branch creation, commit structure, PR description, reviewer assignment, Jira linking | Generator with 4 phases, 1 gate; references git conventions from scan |
| SKIL-05 | /review-pr skill: code review checklist, security, convention adherence, feedback format | Generator with 4 phases, 1 gate; references adopted patterns and compliance rules |
| SKIL-06 | /document-changes skill: changelog, ADR, inline comments, PR descriptions, Jira updates | Generator with 4 phases, 2 gates; references existing documentation conventions |
| SKIL-07 | /spec skill: behavioral spec creation (inputs, outputs, edge cases, failure modes) | Generator with 4 phases, 1 gate; pre-implementation spec crystallization (METH-01) |
| SKIL-08 | /health skill: validate MCP connections, map freshness, permission config, agent consistency | Generator with read-only audit phases, 0 gates; checks all SkillTrees-generated files |
| SKIL-09 | All skills are project-specific (reference actual test framework, file paths, conventions) | Shared scaffold function injects scan-derived data into every skill template |
| SKIL-10 | Runbook alongside each skill file | Per-skill RUNBOOK.md generator with TL;DR + detailed breakdown + frontmatter |
| METH-01 | Spec crystallization: /spec writes behavioral spec before implementation | /spec skill definition with 1 gate at "confirm spec before proceeding" |
| METH-05 | Structural strategy enforcement: SOLID, clean code, DRY, separation of concerns | Pattern reference docs in `.claude/docs/architecture/`; skills self-check against approved patterns |
| METH-06 | Best practices document for detected tech stack | Per-tech best-practices generator with tiered sections (Core Rules, This Project, Extended Guidance) |
| METH-07 | Mutation testing suggestions in test-related workflows | Include mutation testing guidance in /fix-bug and /add-feature skill test phases |
</phase_requirements>

## Standard Stack

### Core (Already in Project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | ^5.8.0 | Language | Already the project language; strict mode enabled |
| Node.js | >=20 | Runtime | Already specified in engines |
| @clack/prompts | ^1.1.0 | Interactive UX | Already used for walkthrough/discussion; reuse for skill selection multiselect |
| js-yaml | ^4.1.0 | YAML frontmatter parsing | Already a dependency; use for validating generated frontmatter if needed |

### Supporting (No New Dependencies)
No new packages needed. Phase 3 is pure code generation using line-builders and the existing file accumulator pattern. The template engine question from STATE.md ("Handlebars vs EJS vs tagged literals") is answered: **use tagged template literals and line-builders**, consistent with every existing generator in the codebase. Adding a template engine would be inconsistent and unnecessary.

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Line-builder (string[]) | Handlebars/EJS templates | External files harder to test, debug, type-check; line-builders are the established pattern |
| YAML frontmatter via string concat | gray-matter library | Adds dependency for trivial string formatting; existing cleanup-skill.ts shows the pattern works fine |

**Installation:** None needed -- all dependencies already present.

## Architecture Patterns

### Recommended Project Structure
```
src/
  output/
    generators/
      skills/
        shared.ts          # Shared scaffold: buildSkillFile(), buildRunbook(), SkillDefinition type
        fix-bug.ts         # generateFixBugSkill(walkthrough, discussion) -> GeneratedFile[]
        add-feature.ts     # generateAddFeatureSkill(...)
        add-integration.ts # generateAddIntegrationSkill(...)
        create-pr.ts       # generateCreatePrSkill(...)
        review-pr.ts       # generateReviewPrSkill(...)
        document-changes.ts# generateDocumentChangesSkill(...)
        spec.ts            # generateSpecSkill(...)
        health.ts          # generateHealthSkill(...)
        index.ts           # SKILL_REGISTRY map + generateSelectedSkills()
      best-practices/
        shared.ts          # Tiered section builder (Core Rules, This Project, Extended Guidance)
        index.ts           # generateBestPractices(walkthrough, discussion) -> GeneratedFile[]
        templates/         # Per-technology content templates (typescript.ts, react.ts, etc.)
    writer.ts              # Extended to call skill generators
  prompts/
    skill-selection.ts     # @clack/prompts multiselect for skill choice with smart defaults
  state/
    types.ts               # Extended with trustLevel, selectedSkills
  shared/
    types.ts               # Extended with SkillDefinition, GateConfig, SkillName types
```

### Pattern 1: Skill Definition Type + Shared Scaffold
**What:** A `SkillDefinition` interface captures each skill's metadata (name, description, phases, gates, risk level) and a `buildSkillFile()` function renders it into the standardized SKILL.md format.
**When to use:** Every skill generator creates a SkillDefinition, then passes it to the shared scaffold.
**Example:**
```typescript
// src/output/generators/skills/shared.ts
interface SkillPhase {
  name: string;
  goal: string;
  instructions: string[];
  successCriteria: string[];
  gateAfter?: boolean; // Is there a checkpoint gate after this phase?
}

interface SkillDefinition {
  name: string;
  description: string;
  phases: SkillPhase[];
  gateCount: number;
  projectType: ProjectType;
  stack: string[];
  requires: string[];
  knowledgeValidation: string[]; // .claude/docs/ paths to read first
}

function buildFrontmatter(def: SkillDefinition): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push(`name: ${def.name}`);
  lines.push(`description: ${def.description}`);
  lines.push(`version: 1.0.0`);
  lines.push(`generated-by: skilltrees`);
  lines.push(`generated-at: ${new Date().toISOString().split('T')[0]}`);
  lines.push(`stack: [${def.stack.join(', ')}]`);
  lines.push(`project-type: ${def.projectType}`);
  lines.push(`requires: [${def.requires.join(', ')}]`);
  lines.push(`phase-count: ${def.phases.length}`);
  lines.push(`gate-count: ${def.gateCount}`);
  lines.push('---');
  return lines.join('\n');
}

function buildSkillFile(def: SkillDefinition): string {
  const lines: string[] = [];
  lines.push(buildFrontmatter(def));
  lines.push('');
  lines.push(`# /st:${def.name}`);
  lines.push('');
  lines.push(def.description);
  lines.push('');
  // Knowledge validation step (Layer 2 decision)
  lines.push('## Before You Begin');
  lines.push('');
  for (const docPath of def.knowledgeValidation) {
    lines.push(`1. Read \`${docPath}\`. State what you learned.`);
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
```

### Pattern 2: Registry-Based Generator Dispatch
**What:** A `SKILL_GENERATORS` map (like RULE_GENERATORS in scoped-rules.ts) maps skill names to generator functions. A `generateSelectedSkills()` function iterates the user's selections and calls the appropriate generator.
**When to use:** In the writer pipeline when accumulating files to write.
**Example:**
```typescript
// src/output/generators/skills/index.ts
const SKILL_GENERATORS: Record<string, SkillGenerator> = {
  'fix-bug': generateFixBugSkill,
  'add-feature': generateAddFeatureSkill,
  'add-integration': generateAddIntegrationSkill,
  'create-pr': generateCreatePrSkill,
  'review-pr': generateReviewPrSkill,
  'document-changes': generateDocumentChangesSkill,
  'spec': generateSpecSkill,
  'health': generateHealthSkill,
};

type SkillGenerator = (
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
) => GeneratedFile[];

export function generateSelectedSkills(
  selectedSkills: string[],
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  for (const skillName of selectedSkills) {
    const generator = SKILL_GENERATORS[skillName];
    if (generator) {
      files.push(...generator(walkthrough, discussion));
    }
  }
  return files;
}
```

### Pattern 3: Smart Defaults by Project Type
**What:** Skill selection defaults vary by detected project type. The multiselect UX pre-checks skills based on `ProjectType`.
**When to use:** In the skill selection prompt before generation.
**Example:**
```typescript
// src/prompts/skill-selection.ts
const SMART_DEFAULTS: Record<ProjectType, string[]> = {
  'api': ['fix-bug', 'add-feature', 'add-integration', 'create-pr', 'review-pr', 'document-changes', 'spec', 'health'],
  'ui-app': ['fix-bug', 'add-feature', 'create-pr', 'review-pr', 'document-changes', 'spec', 'health'],
  'cli': ['fix-bug', 'add-feature', 'create-pr', 'document-changes', 'spec', 'health'],
  'library': ['fix-bug', 'add-feature', 'create-pr', 'review-pr', 'document-changes', 'spec', 'health'],
  'data-pipeline': ['fix-bug', 'add-feature', 'add-integration', 'create-pr', 'document-changes', 'spec', 'health'],
  'monorepo': ['fix-bug', 'add-feature', 'add-integration', 'create-pr', 'review-pr', 'document-changes', 'spec', 'health'],
  'unknown': ['fix-bug', 'add-feature', 'create-pr', 'review-pr', 'document-changes', 'spec', 'health'],
};
```

### Pattern 4: Best Practices Tiered Generation
**What:** Per-technology best-practices files have three tiers: Core Rules (always loaded), This Project (scan-derived), Extended Guidance (consulted during deeper work). A shared builder enforces the budget per tier.
**When to use:** Generating `.claude/docs/best-practices/{tech}.md` files.
**Example:**
```typescript
interface BestPracticesTier {
  coreRules: string[];    // 15-20 lines max
  thisProject: string[];  // 10-15 lines max
  extendedGuidance: string[]; // 50-80 lines max
}

function buildBestPracticesFile(tech: string, tiers: BestPracticesTier): string {
  const lines: string[] = [];
  lines.push(buildBpFrontmatter(tech));
  lines.push('');
  lines.push(`# ${tech} Best Practices`);
  lines.push('');
  lines.push('## Core Rules');
  lines.push('');
  lines.push(...truncateLines(tiers.coreRules, 20));
  lines.push('');
  lines.push('## This Project');
  lines.push('');
  lines.push(...truncateLines(tiers.thisProject, 15));
  lines.push('');
  lines.push('## Extended Guidance');
  lines.push('');
  lines.push(...truncateLines(tiers.extendedGuidance, 80));
  return lines.join('\n');
}
```

### Anti-Patterns to Avoid
- **Monolithic generator:** Do NOT put all 8 skill generators in one file. Each skill gets its own file for testability and maintainability.
- **Hardcoded file paths in skills:** Skills must reference paths derived from scan data (e.g., `walkthrough.stack.testCommand`), not hardcoded paths like `npm test`.
- **Generic instructions:** Each skill must feel project-specific. "Run your test suite" is wrong; "Run `npm run test:unit`" (from scan) is right.
- **Duplicated scaffold logic:** The frontmatter, phase structure, gate markers, and knowledge validation preamble must come from `shared.ts`, not be copy-pasted into each generator.
- **Template strings with embedded logic:** Keep conditional logic in TypeScript, not buried inside template literals. Use the line-builder pattern to conditionally push/skip lines.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| YAML frontmatter | Custom YAML serializer | String concatenation with known keys | Only 10 fixed keys; js-yaml is overkill for generation (fine for parsing) |
| Interactive multiselect | Custom checkbox UI | @clack/prompts multiselect | Already used in discussion re-run; battle-tested, accessible |
| File merge on re-run | Custom diff/merge | Existing `mergeMarkedContent()` from merge.ts | Marker-based merge already proven in Phase 2 |
| State persistence | Custom file I/O | Existing `saveState()`/`loadState()` from state/store.ts | Already handles JSON serialization, path resolution |
| Section budgets | Ad-hoc line counting | Existing `truncateLines()` pattern from claude-md.ts | Proven budget enforcement with "..." truncation |

**Key insight:** Phase 3 is an extension of the existing generator pipeline, not a new system. Every infrastructure piece needed already exists -- the work is writing the 8 skill content generators and the best-practices content generators.

## Common Pitfalls

### Pitfall 1: Skills That Read Like Generic Prompts
**What goes wrong:** Generated skill files contain vague instructions ("analyze the code", "write tests") that could apply to any project, defeating the purpose of SKIL-09 (project-specific).
**Why it happens:** Generator functions don't thread scan data into the skill instructions deeply enough.
**How to avoid:** Every skill phase MUST inject at least one project-specific reference: test command, file path pattern, naming convention, or architecture reference from scan data. Use a `projectReferences()` helper that extracts relevant data per skill context.
**Warning signs:** Skill files that don't mention any file paths, commands, or conventions from the actual scanned project.

### Pitfall 2: Inconsistent Frontmatter Across Files
**What goes wrong:** SKILL.md and RUNBOOK.md for the same skill have mismatched metadata (different stack arrays, different gate counts, typos in names).
**Why it happens:** Frontmatter is built independently in each file instead of from a single source of truth.
**How to avoid:** Both SKILL.md and RUNBOOK.md for a given skill derive their frontmatter from the same `SkillDefinition` object. The `buildFrontmatter()` function is the single source.
**Warning signs:** Tests that validate frontmatter only check SKILL.md but not RUNBOOK.md.

### Pitfall 3: Gate Count Mismatch
**What goes wrong:** The `gate-count` in frontmatter says 2 but the actual SKILL.md content has 3 CHECKPOINT markers (or vice versa).
**Why it happens:** Gates are added manually per phase rather than computed from the SkillDefinition.
**How to avoid:** `buildSkillFile()` should count `phase.gateAfter === true` occurrences and validate against `def.gateCount`. Throw if they don't match. Tests should verify this for all 8 skills.
**Warning signs:** Missing assertion in skill generator tests for gate count consistency.

### Pitfall 4: Best Practices Content Bloat
**What goes wrong:** Core Rules section exceeds 20 lines, breaking the tiered loading model where skills load only Core Rules by default.
**Why it happens:** Template authors stuff too much into "core" because everything feels important.
**How to avoid:** Enforce line budgets with `truncateLines()`. Core Rules must be ruthlessly curated. "This Project" section ONLY contains scan-derived findings, never generic advice.
**Warning signs:** Best practices files over 120 total lines.

### Pitfall 5: Trust Level / Gate UX Not Wired to State
**What goes wrong:** Trust level persisted in state file is ignored; every run prompts interactively regardless.
**Why it happens:** The CLI action doesn't read `trustLevel` from persisted state before running skill workflows.
**How to avoid:** Load trust level from state at CLI startup. Check for `--auto`/`--interactive` override flags. Pass resolved trust level to the skill selection prompt and into generated skill file instructions.
**Warning signs:** State file has trustLevel but the CLI never reads it.

### Pitfall 6: Structural Strategy Enforcement Scope Creep
**What goes wrong:** Skills enforce generic SOLID principles on every project, even when the scanned project doesn't use those patterns.
**Why it happens:** Misreading the requirement -- METH-05 says enforce, but CONTEXT.md clarifies "only enforces observed and approved patterns."
**How to avoid:** Structural strategy references in skills MUST be conditional on adopted patterns or user opt-in from discussion. Well-known principles (SOLID, DRY, etc.) are SUGGESTED for opt-in, not enforced by default.
**Warning signs:** A skill file mentioning "SOLID principles" without checking whether the user opted in.

### Pitfall 7: Re-run Clobbers User-Edited Skills
**What goes wrong:** User manually edits a generated SKILL.md, re-runs skilltrees, and loses their changes.
**Why it happens:** Skill files don't use the marker-based merge system.
**How to avoid:** Wrap generated sections in `<!-- skilltrees:generated -->` markers (from merge.ts). On re-run, only replace content within markers. User edits outside markers are preserved.
**Warning signs:** Skill generation tests don't test the re-run/merge path.

## Code Examples

### Generating a Skill File (Full Pattern)
```typescript
// src/output/generators/skills/fix-bug.ts
import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import type { GeneratedFile } from '../shared.js';
import { buildSkillFile, buildRunbook, type SkillDefinition } from './shared.js';

export function generateFixBugSkill(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const testCmd = walkthrough.stack.testCommand || 'npm test';
  const lintCmd = walkthrough.stack.lintCommand;

  const def: SkillDefinition = {
    name: 'fix-bug',
    description: 'Diagnose and fix a bug in the codebase',
    gateCount: 2,
    projectType: inferProjectType(walkthrough),
    stack: buildStackArray(walkthrough),
    requires: ['stack', 'git-conventions', 'discussion.workflow'],
    knowledgeValidation: [
      '.claude/docs/architecture/',
      '.claude/docs/conventions/code-style.md',
    ],
    phases: [
      {
        name: 'Understand',
        goal: 'Reproduce and understand the bug',
        instructions: [
          'Read the bug description or error message',
          `Search the codebase for related code using the project structure`,
          'Reproduce the issue locally if possible',
          'Identify the root cause, not just the symptom',
        ],
        successCriteria: [
          'Root cause identified with evidence',
          'Affected code path documented',
        ],
        gateAfter: true, // Gate 1: analysis complete
      },
      {
        name: 'Plan',
        goal: 'Design the fix',
        instructions: [
          'Check if a similar fix exists elsewhere in the codebase',
          'Identify all files that need changes',
          'Consider impact on downstream consumers',
        ],
        successCriteria: [
          'Fix approach documented',
          'Affected files listed',
        ],
      },
      {
        name: 'Implement',
        goal: 'Apply the fix',
        instructions: [
          'Make the minimal change that fixes the root cause',
          `Follow project conventions: ${walkthrough.codeConventions.naming.value} naming, ${walkthrough.codeConventions.quotes.value} quotes`,
          ...(lintCmd ? [`Run linter: \`${lintCmd}\``] : []),
        ],
        successCriteria: [
          'Fix applied',
          'No unrelated changes included',
        ],
      },
      {
        name: 'Verify',
        goal: 'Confirm the fix works',
        instructions: [
          `Run existing tests: \`${testCmd}\``,
          'Add a test that would have caught this bug',
          'Verify the original issue is resolved',
        ],
        successCriteria: [
          'All existing tests pass',
          'New regression test added',
          'Original issue no longer reproducible',
        ],
        gateAfter: true, // Gate 2: implementation complete
      },
      {
        name: 'Deliver',
        goal: 'Commit and document',
        instructions: [
          `Commit with format: ${walkthrough.gitConventions.commitFormat.pattern}`,
          'Include what was fixed and why in the commit message',
        ],
        successCriteria: [
          'Commit message follows project conventions',
          'Changes are atomic (one fix per commit)',
        ],
      },
    ],
  };

  return [
    { path: `skills/st-fix-bug/SKILL.md`, content: buildSkillFile(def), description: '/fix-bug skill' },
    { path: `skills/st-fix-bug/RUNBOOK.md`, content: buildRunbook(def), description: '/fix-bug runbook' },
  ];
}
```

### Skill Selection UX
```typescript
// src/prompts/skill-selection.ts
import * as p from '@clack/prompts';
import type { ProjectType } from '../shared/types.js';
import { handleCancel } from './shared.js';

const ALL_SKILLS = [
  { value: 'fix-bug', label: '/st:fix-bug', hint: 'Diagnose and fix bugs' },
  { value: 'add-feature', label: '/st:add-feature', hint: 'Implement new features' },
  { value: 'add-integration', label: '/st:add-integration', hint: 'Add external integrations' },
  { value: 'create-pr', label: '/st:create-pr', hint: 'Create pull requests' },
  { value: 'review-pr', label: '/st:review-pr', hint: 'Review pull requests' },
  { value: 'document-changes', label: '/st:document-changes', hint: 'Document code changes' },
  { value: 'spec', label: '/st:spec', hint: 'Write behavioral specs' },
  { value: 'health', label: '/st:health', hint: 'Audit SkillTrees configuration' },
];

export async function selectSkills(projectType: ProjectType): Promise<string[]> {
  const defaults = SMART_DEFAULTS[projectType] ?? SMART_DEFAULTS['unknown'];

  const selected = await p.multiselect({
    message: 'Which skills should I generate?',
    options: ALL_SKILLS.map(s => ({
      ...s,
      initialValue: defaults.includes(s.value),
    })),
  });

  if (p.isCancel(selected)) {
    handleCancel();
  }

  return selected as string[];
}
```

### Best Practices Index File
```typescript
// Generated: .claude/docs/best-practices/index.md
function generateBestPracticesIndex(techFiles: string[]): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push('generated-by: skilltrees');
  lines.push(`generated-at: ${new Date().toISOString().split('T')[0]}`);
  lines.push('---');
  lines.push('');
  lines.push('# Best Practices');
  lines.push('');
  lines.push('Technology-specific best practices for this project.');
  lines.push('');
  for (const file of techFiles) {
    const name = file.replace('.md', '');
    lines.push(`- [${name}](${file})`);
  }
  return lines.join('\n');
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Rigid step-by-step prompts | Phase-based with high-level guidance | 2025+ (reasoning model era) | Reasoning models perform better with constraints than scripts; CONTEXT.md explicitly calls this out |
| Single monolithic SKILL.md | Lean SKILL.md + RUNBOOK.md + .claude/docs/ | Phase 3 design | Progressive disclosure; survives context compaction |
| Template engine (Handlebars/EJS) | Line-builder (string[]) | Project convention | Type-safe, testable, no external dependency, consistent with all existing generators |

## Open Questions

1. **ProjectType inference location**
   - What we know: ProjectType is inferred from walkthrough stack data via heuristic (per STATE.md decision). It exists as a type in `shared/types.ts`.
   - What's unclear: Where exactly the inference function lives. It may need to be created or extracted.
   - Recommendation: Create a `inferProjectType(walkthrough: WalkthroughResult): ProjectType` utility in `shared/types.ts` or `shared/project-type.ts` if it doesn't already exist.

2. **Mutation testing tool detection**
   - What we know: METH-07 requires mutation testing suggestions in test-related workflows. Common tools: Stryker (JS/TS), mutmut (Python), pitest (Java).
   - What's unclear: Whether the scan data includes enough info to recommend a specific mutation testing tool.
   - Recommendation: Include generic mutation testing guidance in the Verify phase of /fix-bug and /add-feature, with stack-specific tool suggestions based on detected language (e.g., "Consider Stryker Mutator for TypeScript projects").

3. **Health skill ticket creation mechanism**
   - What we know: Health skill should "propose creating Jira tickets/tasks" per CONTEXT.md. But MCP/Jira integration is Phase 6.
   - What's unclear: What the health skill does in Phase 3 without Jira MCP.
   - Recommendation: Phase 3 health skill outputs findings as a markdown checklist. Add a placeholder section "## Actions" with a note that Jira integration will be added in Phase 6. Focus on file validation and pattern violation detection.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^3.0.0 |
| Config file | None explicit (vitest auto-detects from package.json) |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SKIL-01 | /fix-bug skill generates valid SKILL.md + RUNBOOK.md with 2 gates | unit | `npx vitest run tests/output/generators/skills/fix-bug.test.ts -x` | Wave 0 |
| SKIL-02 | /add-feature skill generates valid SKILL.md + RUNBOOK.md with 2 gates | unit | `npx vitest run tests/output/generators/skills/add-feature.test.ts -x` | Wave 0 |
| SKIL-03 | /add-integration skill generates with 3 gates | unit | `npx vitest run tests/output/generators/skills/add-integration.test.ts -x` | Wave 0 |
| SKIL-04 | /create-pr skill generates with 1 gate | unit | `npx vitest run tests/output/generators/skills/create-pr.test.ts -x` | Wave 0 |
| SKIL-05 | /review-pr skill generates with 1 gate | unit | `npx vitest run tests/output/generators/skills/review-pr.test.ts -x` | Wave 0 |
| SKIL-06 | /document-changes skill generates with 2 gates | unit | `npx vitest run tests/output/generators/skills/document-changes.test.ts -x` | Wave 0 |
| SKIL-07 | /spec skill generates with 1 gate | unit | `npx vitest run tests/output/generators/skills/spec.test.ts -x` | Wave 0 |
| SKIL-08 | /health skill generates with 0 gates | unit | `npx vitest run tests/output/generators/skills/health.test.ts -x` | Wave 0 |
| SKIL-09 | All skills inject project-specific references | unit | `npx vitest run tests/output/generators/skills/shared.test.ts -x` | Wave 0 |
| SKIL-10 | Each skill has collocated RUNBOOK.md | unit | covered by per-skill tests above | Wave 0 |
| METH-01 | /spec skill defines behavioral spec workflow | unit | covered by SKIL-07 test | Wave 0 |
| METH-05 | Structural strategy references conditional on adopted patterns | unit | `npx vitest run tests/output/generators/skills/shared.test.ts -x` | Wave 0 |
| METH-06 | Best practices docs generated per tech | unit | `npx vitest run tests/output/generators/best-practices.test.ts -x` | Wave 0 |
| METH-07 | Mutation testing suggestions in test phases | unit | covered by SKIL-01 and SKIL-02 tests | Wave 0 |
| ALL | Skill selection UX + writer integration | integration | `npx vitest run tests/output/generators/skills/integration.test.ts -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/output/generators/skills/shared.test.ts` -- shared scaffold, frontmatter builder, gate count validation
- [ ] `tests/output/generators/skills/fix-bug.test.ts` -- fix-bug skill generator
- [ ] `tests/output/generators/skills/add-feature.test.ts` -- add-feature skill generator
- [ ] `tests/output/generators/skills/add-integration.test.ts` -- add-integration skill generator
- [ ] `tests/output/generators/skills/create-pr.test.ts` -- create-pr skill generator
- [ ] `tests/output/generators/skills/review-pr.test.ts` -- review-pr skill generator
- [ ] `tests/output/generators/skills/document-changes.test.ts` -- document-changes skill generator
- [ ] `tests/output/generators/skills/spec.test.ts` -- spec skill generator
- [ ] `tests/output/generators/skills/health.test.ts` -- health skill generator
- [ ] `tests/output/generators/skills/integration.test.ts` -- full pipeline integration
- [ ] `tests/output/generators/best-practices.test.ts` -- best practices generation
- [ ] `tests/prompts/skill-selection.test.ts` -- skill selection UX with smart defaults
- [ ] Test fixtures: `makeWalkthrough()` and `makeDiscussion()` helpers (extend existing pattern from scoped-rules.test.ts)

## Sources

### Primary (HIGH confidence)
- Existing codebase: `src/output/generators/scoped-rules.ts` -- registry dispatch pattern
- Existing codebase: `src/output/cleanup-skill.ts` -- SKILL.md frontmatter format
- Existing codebase: `src/output/cleanup-tasks.ts` -- line-builder pattern
- Existing codebase: `src/output/generators/claude-md.ts` -- section budget system
- Existing codebase: `src/output/writer.ts` -- file accumulator and writer pipeline
- Existing codebase: `src/output/merge.ts` -- marker-based merge for re-runs
- Existing codebase: `src/prompts/discussion/types.ts` -- DiscussionResult structure
- Existing codebase: `tests/output/generators/scoped-rules.test.ts` -- test pattern with makeWalkthrough()

### Secondary (MEDIUM confidence)
- CONTEXT.md decisions -- all design decisions from discuss-phase

### Tertiary (LOW confidence)
- None -- this phase builds on established project patterns with no external dependencies

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies, all patterns from existing codebase
- Architecture: HIGH -- extends established generator/writer pipeline with proven patterns
- Pitfalls: HIGH -- derived from analysis of existing code patterns and CONTEXT.md constraints

**Research date:** 2026-03-11
**Valid until:** 2026-04-11 (stable -- internal code generation, no external API dependencies)
