# Phase 3: Skill Generation - Context

**Gathered:** 2026-03-11
**Status:** Ready for planning

<domain>
## Phase Boundary

User gets a complete set of project-specific slash-command skill files that define structured workflows for bug fixes, features, integrations, PRs, reviews, documentation, specs, and health checks. Each skill references the actual test framework, file paths, and conventions of the scanned project. Runbooks, best-practices docs, and frontmatter metadata are included.

</domain>

<decisions>
## Implementation Decisions

### Skill Workflow Structure
- **Phase-based with mandatory gates (Option C hybrid)** — Each skill has 4-5 workflow phases (Understand → Plan → Implement → Verify → Deliver) with success criteria per phase
- **No micro-step scripting** — Define the what and why, provide constraints, let Claude determine the how within each phase
- **Mandatory gates are the only hard checkpoints** — Everything else is flexible
- **Reference material in supporting files** — SKILL.md stays lean, detail goes in RUNBOOK.md and `.claude/docs/` references
- **Gate count matched to skill risk level:**
  - 0 gates: `/st:health` (read-only audit)
  - 1 gate: `/st:create-pr`, `/st:review-pr`, `/st:spec` (output-only, confirm before submitting)
  - 2 gates: `/st:fix-bug`, `/st:add-feature`, `/st:document-changes` (analysis complete + implementation complete)
  - 3 gates: `/st:add-integration` (contract defined + implementation complete + error handling review)

### Checkpoint Behavior
- **Persistent trust level** — Stored in `.claude/skilltrees-state.json`, defaults to interactive
- **Per-invocation override** — `--auto` or `--interactive` flag overrides persistent setting for one run
- **Interactive gate prompt:** Proceed / Abort / free-text input (user can type redirection instructions)
- **First gate includes auto reminder:** "Tip: use --auto to skip checkpoints"
- **Auto mode skips all gates** — Claude runs start to finish without pausing

### Runbook Format
- **Dual-purpose, collocated with skill** at `skills/st-{name}/RUNBOOK.md`
- **TL;DR section** — What it does, when to use it, expected inputs/outputs (quick human reference)
- **Detailed process breakdown** — Full phase-by-phase explanation Claude can read and explain when users ask
- **Same frontmatter as skill files** for consistency and tracking

### Best Practices Documents
- **Per-tech files with index** — `.claude/docs/best-practices/index.md` for navigation, one file per detected technology (e.g., `typescript.md`, `react.md`, `postgresql.md`)
- **Content structure: generic + scan-tailored** — Each file has generic industry best practices as foundation, plus a "This Project" section with scan-derived findings
- **Tiered sections within each file:**
  1. **Core Rules** (15-20 lines) — Always-follow essentials, loaded by skills
  2. **This Project** (10-15 lines) — Scan-derived, project-specific patterns
  3. **Extended Guidance** (50-80 lines) — Patterns, anti-patterns, examples, consulted during deeper work
- **Refresh on re-run** — Regenerate from fresh scan data, only prompt user for confirmation if scan data actually changed

### Frontmatter Metadata
- All generated skill artifacts (SKILL.md, RUNBOOK.md, best-practices files) include YAML frontmatter:
  ```yaml
  name: fix-bug
  description: Diagnose and fix a bug in the codebase
  version: 1.0.0
  generated-by: skilltrees
  generated-at: 2026-03-11
  stack: [typescript, react, postgresql]
  project-type: api
  requires: [stack, git-conventions, discussion.workflow]
  phase-count: 4
  gate-count: 2
  ```
- `requires` field lists scan data dependencies — used by re-run logic to determine if skill needs refresh
- `project-type` field documents which project type influenced generation

### Skill Selection UX
- **User chooses which skills to generate** — After scan, present the full list of 8 skills with smart defaults checked based on project type
- **Smart defaults by project type:**
  - API: all 8 checked
  - UI app: all except add-integration
  - CLI: all except add-integration, review-pr
  - Library: all except add-integration
  - (User can check/uncheck any regardless of defaults)

### Health Skill Scope
- **Full audit tool**, not just config validation
- Checks all SkillTrees-generated files (CLAUDE.md, settings.json, skills, docs, rules)
- Checks for **pattern violations** — code that doesn't follow adopted/approved patterns
- **Proposes creating Jira tickets/tasks** for issues found — user approves before creation
- Expanded in later phases as more features land (agents in Phase 4, maps in Phase 5, MCP in Phase 6)

### Structural Strategy Enforcement
- **Only enforces observed and approved patterns** — No generic SOLID enforcement
- Sources: adopted patterns from Phase 1 scan + manually entered conventions from Phase 2 discussion + user-confirmed best practices
- **Well-known principles suggested if not detected** — SOLID, clean code, DRY, separation of concerns, Atomic Design Principles offered for user opt-in even if not found in scan (important for early-stage projects where patterns haven't surfaced yet)
- Pattern reference docs live in `.claude/docs/architecture/` alongside existing architecture files
- **Referenced in both implementation skills and review skills** — Implementation skills self-check against approved patterns, review skills audit against them

### Claude's Discretion
- Exact wording and structure of each skill's phase instructions
- How to map scan results to skill-specific references (which docs to point to per skill)
- Internal generator implementation (line-builder details, conditional sections)
- How many phases per skill (4-5 is the range, exact count per skill is flexible)
- RUNBOOK.md section structure beyond TL;DR + detailed breakdown
- How to present the skill selection multiselect UX

</decisions>

<specifics>
## Specific Ideas

- Skills are the primary knowledge validation mechanism (Phase 2 Layer 2 decision) — each skill starts with "Read relevant .claude/docs/ files. State what you learned." This forces proof of context loading and survives context compaction
- Research finding: reasoning models perform better with high-level guidance, not rigid scripts. Overly prescriptive prompts create fragile logic. Define constraints, let Claude reason within them
- Progressive disclosure: SKILL.md lean, RUNBOOK.md has detail, `.claude/docs/` has reference material. Claude loads what it needs when it needs it
- Gate prompt with free-text input allows users to redirect Claude mid-workflow without aborting — e.g., "skip the spec step, I already wrote one at docs/spec.md"
- For early-stage projects: suggest well-known principles (SOLID, Atomic Design, etc.) proactively since patterns may not have surfaced yet in the codebase

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/output/writer.ts`: Accumulate `{ path, content, description }[]` → batch-write pattern. Skill generation adds to this array
- `src/output/cleanup-skill.ts`: Existing skill file generator — follows exact SKILL.md frontmatter format. Template for all Phase 3 skill generators
- `src/output/cleanup-tasks.ts`: Line-builder pattern (`lines: string[]` → `lines.join('\n')`) — reuse for all skill content generation
- `src/output/generators/claude-md.ts`: Section budget system with surplus redistribution — reuse for tiered best-practices generation
- `src/output/generators/reference-docs.ts`: Architecture/conventions doc generator — extend for best-practices docs
- `src/output/generators/scoped-rules.ts`: Rule generator map pattern (`Record<string, generator>`) — reuse for per-skill generator dispatch
- `src/output/merge.ts`: Marker-based merge (`<!-- skilltrees:generated -->`) — apply to skill files for idempotent re-runs
- `src/prompts/discussion/types.ts`: DiscussionResult with workflow, conventions, autonomy, tribal, compliance — all consumed by skill generators
- `src/prompts/shared.ts`: presentField(), confidenceLabel(), handleCancel() — reuse for skill selection UX
- `src/state/store.ts`: saveState()/loadState() with PersistedState — extend with trustLevel, selectedSkills keys

### Established Patterns
- **Generator function pattern**: `generateXXX(walkthrough, discussion) → GeneratedFile[]` — pure, testable
- **Conditional generation**: Only generate files when relevant data exists (e.g., cleanup skill only if patterns adopted)
- **Frontmatter format**: YAML between `---` markers, established in `cleanup-skill.ts`
- **@clack/prompts multiselect**: Used for category selection in discussion re-run — reuse for skill selection
- **Dry-run support**: All generators accumulate into array, writer checks dryRun flag before writing
- **State persistence**: Flat keys in `.claude/skilltrees-state.json`

### Integration Points
- `src/cli.ts`: After `writeOutputFiles()` currently generates CLAUDE.md, settings.json, docs, rules, cleanup — skill generation extends this same call
- `src/state/types.ts`: Extend PersistedState with `trustLevel: 'interactive' | 'auto'`, `selectedSkills: string[]`
- `src/output/writer.ts`: Add skill file generation calls alongside existing generators
- `src/shared/types.ts`: Add SkillConfig, GateConfig, TrustLevel types
- `skills/st-init-project/SKILL.md`: Existing skill entry point — may need update to reference Phase 3 capabilities in description

</code_context>

<deferred>
## Deferred Ideas

- Configurable skill prefix (let users choose instead of /st:) — future enhancement
- Agent configs that reference skills (AGNT-01 through AGNT-11) — Phase 4
- Adversarial review agent using review skill checklist — Phase 4
- Convergence criteria ("done" = no reviewer finds issues) — Phase 4 (METH-03)
- Feedback routing (reviewer findings → correct phase) — Phase 4 (METH-04)
- Hook-based auto-refresh of best practices when deps change — Phase 5
- Health skill expansion: MCP connection checks — Phase 6
- Health skill expansion: agent consistency checks — Phase 4
- Deep analysis maps (schema, workflow, dependency, purity) — Phase 5

</deferred>

---

*Phase: 03-skill-generation*
*Context gathered: 2026-03-11*
