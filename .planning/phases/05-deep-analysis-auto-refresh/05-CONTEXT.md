# Phase 5: Deep Analysis & Auto-Refresh - Context

**Gathered:** 2026-03-13
**Status:** Ready for planning

<domain>
## Phase Boundary

User gets rich analysis maps (schema, workflows, dependencies, purity) that auto-refresh via skill phases, plus operational tooling for session continuity, decision tracking, atomic commits, and CLI state management. Maps are gitignored local artifacts optimized for Claude agent consumption. Operational tooling is lightweight — leverages Claude Code native capabilities where they exist, adds thin CLI wrappers and generated templates where they don't.

</domain>

<decisions>
## Implementation Decisions

### Deep Analysis Maps — Format & Location
- **Claude-agent-optimized markdown** — Structured, reference-heavy, machine-friendly. Not narrative documentation for humans
- **Gitignored local artifacts** in `.claude/maps/` — Never committed, no merge conflicts between branches
- **One file per domain** — `schema-map.md`, `workflow-map.md`, `dependency-map.md`, `purity-map.md`. Avoids fragmentation while staying comprehensive
- **Top-level `.claude/maps/` directory** — Separate from `.claude/docs/` because maps have refresh semantics that regular docs don't
- **Cross-linked between maps** — Workflow map references schema entities, dependency graph nodes reference purity classifications, etc. Inline links like `see schema-map.md#User`
- **YAML frontmatter** on each map file: `refreshed-at`, `triggered-by`, `scanner-version`, `domain`

### Deepening Existing Scanners
- **Phase 1 scanners are shallow (MEDIUM confidence)** — Phase 5 deepens all four:
  - **Schema scanner:** Add constraints, indexes, cascade rules, validators, column types beyond basic field/type pairs
  - **Workflow scanner:** Add middleware chains, auth guards, error handlers, response transformers — full request lifecycle
  - **Dependency graph scanner:** Add transitive consumers, test coverage per node, impact radius metrics
  - **Purity scanner:** Add effect categories (I/O, network, DB, state mutation), boundary crossing points
- **Deepened scanners produce the same result types (extended)** — Backward-compatible with Phase 1 consumers

### Map Refresh Timing
- **Full refresh at task start** — Every skill's "Before You Begin" phase includes map refresh from current working tree. Maps are always current when Claude begins work
- **Incremental update pre-push** — Branch-scoped refresh via `git diff` of changed files only, before the final push step in create-pr
- **All four domains refresh together** — No partial staleness scenario. One refresh call updates all maps
- **Always-refresh model** — No staleness threshold. Maps regenerate every time, timestamp is informational only

### Convention Drift Detection
- **Inline in map files** — Drift findings embedded as a "Drift" section within each map file, not a separate report
- **Resets on each refresh** — Shows current-state drift only, no accumulation across sessions
- **Surfaces naturally** — Claude reads drift as part of map context during work, no special alerting mechanism

### Freshness Timestamps
- **Frontmatter `refreshed-at`** with ISO timestamp on every map file
- **`triggered-by` field** — Records what triggered the refresh (e.g., `/st:fix-bug task start`, `pre-push incremental on branch feature/user-auth`)
- **Informational only** — No blocking or warning based on staleness. Always-refresh model makes staleness irrelevant

### Hook Mechanics
- **No Claude Code hook configs needed** — Refresh logic lives in skill phases, not PostToolUse hooks
- **Task-start refresh** is a phase instruction in every implementation skill (fix-bug, add-feature, add-integration, spec)
- **Pre-push refresh** is a phase instruction in create-pr skill, after adversarial review converges

### Session Pause/Resume (OPS-02)
- **No custom infrastructure** — Claude Code natively supports `--continue` and `--resume`
- **Generated CLAUDE.md section** — "Session Continuity" section tells Claude to check `skilltrees-state.json` and `.claude/maps/` for context when starting work
- **State persistence already exists** — `.claude/skilltrees-state.json` survives across sessions, provides full context on resume

### Decision Journal (OPS-04)
- **Generated `.claude/decisions/` directory** with agent-tuned ADR template
- **Lightweight frontmatter-heavy format** — Machine-parseable, not standard ADR prose:
  ```yaml
  ---
  id: ADR-001
  title: Use event sourcing for audit trail
  status: accepted
  date: 2026-03-13
  decided-by: engineer
  domain: architecture
  ---
  Context: [why this decision was needed]
  Decision: [what was decided]
  Alternatives: [what was rejected and why]
  Impact: [what this affects]
  ```
- **TPM agent references decision journal** — Logs significant architectural choices during work
- **`/st:decision` not needed** — Agents log decisions as part of their workflow, no separate skill invocation required

### Atomic Commits (OPS-05)
- **Instruction-based enforcement is sufficient** — Create-pr skill and engineer agent already instruct atomic commits
- **Optional `.commitlintrc` template** for compliance-heavy projects (detected via `discussion.compliance.frameworks`)
- **No tracking infrastructure** — No commit batch state, no pre-commit hooks by default

### CLI Commands (OPS-06)
- **Three new subcommands** added to the existing Commander.js CLI:
  - `skilltrees status` — Show current state: generated files, last scan timestamp, map freshness, adopted patterns
  - `skilltrees refresh` — Re-run map generation from current working tree without full scan/discussion
  - `skilltrees journal` — Display decision log from `.claude/decisions/`
- **Thin wrappers** — These read state/files and format output. No complex logic

### Claude's Discretion
- Exact scanner deepening implementation (what regex/parsing to add per scanner)
- Map file internal structure (sections, headings, cross-link format)
- How `skilltrees refresh` invokes scanners without the full pipeline
- CLI output formatting for status/journal commands
- Decision template exact field set beyond the specified frontmatter
- How incremental pre-push refresh determines which domains are affected by git diff

</decisions>

<specifics>
## Specific Ideas

- Maps as gitignored local artifacts is the key insight — eliminates the entire class of merge conflict problems that would arise from concurrent branch work
- Always-refresh at task start means Claude never works with stale context, which is more valuable than incremental tracking
- Convention drift inline in maps means Claude naturally discovers drift during its normal "read context" phase — no special drift-checking workflow needed
- The three CLI commands (status, refresh, journal) serve users who want to inspect SkillTrees state without opening files manually. Low effort, reasonable value for team adoption
- Session continuity via CLAUDE.md documentation rather than custom tooling respects Claude Code's existing capabilities instead of fighting them
- Decision journal with frontmatter format matches the project's pattern of machine-parseable generated files (skills, agents, best-practices all use YAML frontmatter)

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/scanners/schema/detector.ts`: SchemaScanner with Prisma/Django/SQLAlchemy parsers — deepen with constraint/index extraction
- `src/scanners/workflows/detector.ts`: WorkflowScanner with Express/Next/Flask/Django/Spring route detection — deepen with middleware/auth/error handling
- `src/scanners/dependencies/graph.ts`: DependencyGraphScanner with import parsing, fan-in/fan-out, circular detection — deepen with transitive analysis and coverage mapping
- `src/scanners/purity/classifier.ts`: PurityScanner with import pattern matching — deepen with effect categorization and boundary detection
- `src/output/writer.ts`: writeOutputFiles() with GeneratedFile[] accumulation — map generation adds to this pipeline
- `src/output/merge.ts`: mergeMarkedContent() — maps don't need merge (gitignored), but decision templates do
- `src/state/store.ts`: loadState()/saveState() — status command reads this, refresh command updates timestamp
- `src/state/types.ts`: PersistedState — extend with `lastMapRefresh: string`, `generatedMaps: string[]`
- `src/cli.ts`: Commander.js with single `scan` command — add `status`, `refresh`, `journal` subcommands
- `src/shared/fs.ts`: discoverFiles(), readFileContent(), fileExists() — reuse for map file I/O
- `src/pipeline/runner.ts`: runPipeline() with sequential scanner execution — refresh command runs subset of scanners

### Established Patterns
- **Generator function signature**: `(walkthrough, discussion) => GeneratedFile[]` — map generators follow this
- **Scanner interface**: `name`, `scan(context)`, `appliesTo(context)` — deepened scanners extend existing implementations
- **Line-builder pattern**: `lines: string[]` → `lines.join('\n')` — map content assembly
- **Frontmatter**: YAML between `---` markers with generation metadata
- **Conditional generation**: Only include sections when relevant data exists (e.g., no schema map if no ORM detected)

### Integration Points
- `src/cli.ts`: Add three new Commander subcommands, extend scan command to include map generation
- `src/state/types.ts`: Extend PersistedState with map metadata fields
- `src/output/writer.ts`: Add map generation calls, add `.gitignore` update for `.claude/maps/`
- `src/scanners/schema/detector.ts`: Deepen SchemaModel with constraints, indexes, cascade rules
- `src/scanners/workflows/detector.ts`: Deepen RouteInfo with middleware, auth, error handling
- `src/scanners/dependencies/graph.ts`: Deepen DependencyGraphResult with transitive analysis, coverage
- `src/scanners/purity/classifier.ts`: Deepen ModuleClassification with effect categories
- Skills referencing maps: fix-bug, add-feature, add-integration, spec (task-start refresh), create-pr (pre-push refresh)

</code_context>

<deferred>
## Deferred Ideas

- Wave-based parallel execution of independent agent tasks (OPS-01) — Phase 6
- MCP server references in agent configs (Jira for TPM, GitHub for PR reviewer) — Phase 6
- CodeRabbit background monitoring agent (hooks + polling) — Phase 6
- AST-level code parsing for deeper component detection (ADV-01) — v2
- Monorepo per-workspace scanning and generation (ADV-02) — v2
- Cross-service dependency mapping for microservice architectures (ADV-03) — v2
- Configurable skill prefix (let users choose instead of /st:) — future enhancement
- Pre-commit hook enforcement for atomic commits (opt-in for compliance projects) — future enhancement

</deferred>

---

*Phase: 05-deep-analysis-auto-refresh*
*Context gathered: 2026-03-13*
