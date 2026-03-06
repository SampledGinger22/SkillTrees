# Phase 1 Context: CLI Foundation & Stack Detection

**Phase:** 1
**Created:** 2026-03-06
**Status:** Decisions captured, ready for research/planning

## Prior Decisions (from research/roadmap)

These are already locked and should NOT be re-discussed:

- **Stack:** TypeScript 5.8+ / Node.js 22 LTS
- **Dependencies:** Commander.js 14.x, @clack/prompts 1.1.x, fast-glob 3.x, simple-git 3.32.x, Zod 4.x (zod/mini), picocolors 1.x, js-yaml 4.x, smol-toml 1.x
- **Build/test:** tsup 8.5.x, Vitest 4.x, tsx for dev
- **Architecture:** Pipeline (detect -> scan -> analyze -> confirm -> write), scanner plugin registry, marker-file heuristics
- **CLAUDE.md cap:** 200 lines / 2,000 tokens hard limit
- **State persistence:** Scan results + user overrides persisted for incremental refresh

## Decisions from Discussion

### 1. Confirmation Flow UX

**Decision:** Category-by-category walkthrough with mandatory confirmation.

- Each scan category (stack, git conventions, code conventions, structure, partial patterns) is presented as its own step
- **No skip option** — user must either confirm or edit each category before proceeding
- Edit mode provides **field-level control** within each category (user can change individual values)
- **Confidence levels** shown for each detection: HIGH, MEDIUM, LOW
- **LOW confidence** = tool asks user directly instead of guessing (shows best guess as editable default)
- **Final summary** shown after all categories are confirmed, before proceeding to generation
- User confirms the final summary to proceed

**Walkthrough order:**
1. Stack detection (language, framework, runtime, pkg manager, test/lint commands)
2. Git conventions (commit format, branch naming)
3. Code conventions (indentation, quotes, naming style, import patterns)
4. File structure (semantic annotations of directory purposes)
5. Partial patterns (own dedicated step — see below)
6. Final summary → proceed to generation

### 2. Partial Pattern Handling

**Decision:** Dedicated walkthrough step with dual output (checklist + skill).

- **Threshold:** 40-70% adoption across applicable files = flagged as "partial"
- Below 40% = not flagged (noise)
- Above 70% = auto-adopted as convention BUT still shown in confirmation (user always confirms, never auto-accepted silently)
- Partial patterns get their **own walkthrough step** (step 5 in confirmation flow)
- For each partial pattern, user decides: **adopt as standard** or **ignore**
- If adopted, tool generates:
  1. **Markdown checklist** in `.claude/cleanup-tasks.md` listing non-adherent files
  2. **`/st:cleanup` skill** that Claude can run to fix non-adherent files one by one

### 3. Dry-Run / Preview Output

**Decision:** Scan results + file list with opt-in per-file content preview.

- Dry-run shows all scan results (what was detected)
- Shows list of files that would be generated, with estimated line counts
- User can select any file by number to preview its full content
- **Full interactive confirmation walkthrough runs** even in dry-run mode
- Only difference from real run: **no files are written** at the end
- Invoked via a flag (e.g., `--dry-run` on the skill invocation)

### 4. Package Naming & CLI Invocation

**Decision:** `skilltrees` npm package, Claude Code skill only, `/st:` prefix namespace.

- **npm package name:** `skilltrees`
- **Entry point:** Claude Code skill only — no standalone CLI mode
- **Installation:** `npm install -g skilltrees` with **postinstall auto-registration** into `~/.claude/`
- **All skills use `/st:` prefix** to avoid conflicts with built-in Claude or GSD commands:
  - `/st:init-project` — main init/scan command
  - `/st:fix-bug`, `/st:add-feature`, `/st:create-pr`, `/st:review-pr`, etc. (generated in later phases)
  - `/st:cleanup` — fix files that don't follow adopted patterns
  - `/st:health` — validate config freshness and MCP connections
- **No standalone CLI binary** — the tool runs exclusively within Claude Code's skill system

## Code Context

**Codebase state:** Greenfield — no source code exists yet. Only `.planning/` directory with project docs and research.

**Key files for Phase 1 implementation:**
- `src/cli/` — Skill entry point (replaces traditional CLI commands since this is Claude Code skill-only)
- `src/scanners/` — All scanner modules (stack, conventions, schema, workflows, structure, patterns)
- `src/pipeline/` — Pipeline runner connecting scanners to confirmation flow
- `src/state/` — State persistence for scan results and user overrides
- `src/shared/` — Types, utilities, git helpers

**Reusable assets:** None (greenfield). Architecture research at `.planning/research/ARCHITECTURE.md` has detailed project structure and patterns to follow.

## Deferred Ideas

- Configurable skill prefix (let users choose their own instead of `/st:`) — possible future enhancement
- Configurable partial pattern threshold via CLI flag — possible future enhancement
- Non-interactive dry-run mode for CI/scripting — possible future enhancement

## Impact on Downstream Phases

- Phase 2 (Context Gathering) will use the same confirmation walkthrough UX pattern for discussion questions
- Phase 3 (Skill Generation) must generate all skills with `/st:` prefix
- Phase 4 (Agent Generation) must reference `/st:` prefixed skills in agent configs
- The postinstall auto-registration pattern affects how skills are discovered by Claude Code

---
*Context captured: 2026-03-06*
*Next step: /gsd:plan-phase 1 (or /gsd:research-phase 1 if needed)*
