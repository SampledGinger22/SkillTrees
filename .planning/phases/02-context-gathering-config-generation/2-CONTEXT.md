# Phase 2: Context Gathering & Config Generation - Context

**Gathered:** 2026-03-11
**Status:** Ready for planning

<domain>
## Phase Boundary

User completes an interactive discussion phase and receives a project-specific CLAUDE.md, safe permission config (.claude/settings.json), granular reference docs (.claude/docs/), scoped rule files (.claude/rules/), and a post-init onboarding summary — all tailored to their codebase. Re-running on an already-configured repo merges intelligently without clobbering manual edits.

</domain>

<decisions>
## Implementation Decisions

### Discussion Question Flow
- **Tiered: essentials + conditional** — Small core set always asked (autonomy boundaries, tribal knowledge, compliance), plus conditional questions triggered by scan results (no DB detected → skip DB questions, API project → ask about endpoint conventions)
- **15-20 questions total** — Thorough coverage across all DISC requirements, takes a few minutes
- **Mixed UX by question type** — Yes/no for binary questions, multi-select for categorical ones (deployment methods, compliance frameworks), free-text only for genuinely open-ended ones (tribal knowledge, gotchas)
- **Compliance: checklist + consequence preview** — User selects applicable frameworks (HIPAA, SOC2, PCI-DSS, GDPR, etc.), then sees what each selection means for generated config (e.g., "HIPAA selected → will add: no PHI in logs, encryption-at-rest checks, audit trail rules")

### CLAUDE.md Content Strategy
- **Rules-first allocation** — Prioritize constraints and conventions that enforce the workflow loop (read ticket → research → test → validate → fix/add → test → validate → commit → push → PR). Convention rules and guardrails get top billing
- **Fixed section budgets initially, then redistribute** — Start with fixed line allocations per section. After generation, redistribute unused lines from empty sections (e.g., no compliance) to sections that need more depth
- **Workflow summary in CLAUDE.md, detail in skills** — 3-line workflow summary in CLAUDE.md ("All changes follow: understand → validate → implement → verify → deliver. See /st:fix-bug and /st:add-feature for full process."). Full detailed steps live in skill files
- **Existing CLAUDE.md handling: user chooses** — If CLAUDE.md exists, ask user: "Replace entirely, or merge alongside existing content?" If merge → insert below `<!-- skilltrees:generated -->` marker, analyze original content, suggest removals with TLDR explanations. If replace → full overwrite

### Reference File Architecture
- **Pointers everywhere, no content copies** — All reference files use `see src/services/auth.ts:15-45` style references. No duplicated code content
- **Staleness prevention** — Before running, detect if code changed since last scan. If so, run targeted re-scan of affected areas only (not full pipeline) to refresh pointers
- **Topic-based top level, scan-driven subdivisions:**
  - `.claude/docs/architecture/` — One file per major directory/layer detected (services.md, controllers.md, models.md)
  - `.claude/docs/conventions/` — Split by type (git.md, code-style.md, naming.md)
  - `.claude/docs/compliance/` — One file per framework if applicable (hipaa.md, soc2.md)
  - `.claude/docs/workflows/` — Detected application workflows (request-lifecycle.md, auth-flow.md)
  - If a category only has enough for one file, stays as one file. No empty subdivisions

### .claude/rules/ Generation
- **Scoped per-directory rule files** — Short, high-priority rules that survive context compaction better than CLAUDE.md entries
- **Generated from scan results** — Critical constraints per directory (e.g., `src/services/` gets a rule about dependency injection patterns, `src/api/` gets a rule about error response format)
- **Complements CLAUDE.md** — CLAUDE.md has universal rules, .claude/rules/ has directory-scoped rules

### Knowledge Validation (3 layers)
- **Layer 1 (CLAUDE.md):** Short instruction — "Before modifying code, read the relevant .claude/docs/ file for that area. Skipping this causes convention violations and rework."
- **Layer 2 (Skills — primary mechanism):** Each /st:fix-bug, /st:add-feature skill starts with "Read .claude/docs/{relevant files}. State what you learned." Forces proof of loading. Skills reload fresh every invocation, surviving context compaction
- **Layer 3 (Hooks — hard safety only):** Reserved for permission enforcement (don't edit .env, don't force push). Not used for knowledge validation

### Idempotent Re-Run Behavior
- **Detection: always ask user** — "I found existing SkillTrees files (state file from [date], existing CLAUDE.md). Treat as re-run (merge), or start fresh?" Detection signals inform the prompt but user decides
- **Discussion re-run: summary + selective re-do** — Show summary of all previous answers, ask "Which areas do you want to update?" User picks categories to re-answer, rest stay as-is
- **Generated files: regenerate, diff, and confirm** — Regenerate all files, show diff of what changed per file. User confirms each change or skips. Files with `<!-- skilltrees:generated -->` marker are candidates for overwrite. Files without marker assumed user-created and left alone
- **Scan: smart re-scan** — Check file modification timestamps against last scan. Only re-run scanners for areas with changed files
- **settings.json: own keys only** — SkillTrees manages its own permission keys, never touches other settings (MCP servers, custom config). Offers opt-in: "I see additional settings. Want me to review and update those too?"

### Permission Rule Design
- **Progressive trust with 3 levels** — User picks trust level during discussion:
  - **Strict:** Deny everything except explicitly detected build/test/lint commands
  - **Standard:** Deny known dangerous operations and sensitive files, allow detected commands and standard read operations
  - **Permissive:** Allow most things, only deny truly destructive ops and secrets
- **Full command listing** — All allowed and denied commands fully listed for each trust level, comprehensive and transparent
- **Allow list from scan only + user additions** — Only allow commands explicitly found in package.json scripts, Makefile targets, CI configs. Then ask user: "Want to add or remove any commands?"
- **Sensitive file patterns: universal base + stack-specific + scan-detected** — Base list (.env*, *.pem, *.key, *.cert, secrets/), plus stack additions (Python: .pypirc, Node: .npmrc with auth, Docker: *.dockerconfigjson), plus anything scanner found. Present full list for user approval with add/whitelist options
- **Read/write split for access control:**
  - **No access:** .env*, *.pem, *.key, credentials — denied for all tools
  - **Read-only:** docker-compose.yml, CI configs, Terraform, Makefiles, *.lock files — Claude reads for context, can't modify
  - **Full access:** Source code, tests, docs — no restrictions

### Claude's Discretion
- Exact wording of discussion questions (as long as they cover DISC-01 through DISC-08)
- CLAUDE.md section ordering within the rules-first priority
- Internal file generation implementation (template engine choice, string builders, etc.)
- Exact diff presentation format during re-run merges
- Which scan results map to which .claude/docs/ subdivisions

</decisions>

<specifics>
## Specific Ideas

- "I just need the read ticket, research, test, validate, fix or add, test, validate, commit, push, PR process to be bulletproof" — This workflow loop is the primary optimization target for all generated config
- Compliance consequence preview: show users exactly what opting into a framework means for their generated config, not just a checkbox
- Reference files should use file:line pointers to actual code, never copy content — prevents staleness
- .claude/rules/ files survive context compaction better than CLAUDE.md — use them for critical per-directory constraints
- Community finding: CLAUDE.md instructions degrade over long conversations due to context compaction. Keep CLAUDE.md short and punchy, put detail in skills

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/prompts/walkthrough.ts`: WalkthroughResult interface and runWalkthrough() — Phase 2 discussion follows same composition pattern (category functions → accumulate results → summary → confirm)
- `src/prompts/shared.ts`: presentField(), confidenceLabel(), handleCancel() — Reuse for discussion UX, add presentChoice() for multi-option questions
- `src/prompts/categories/*.ts`: confirmX() pattern — Each category gets its own function, returns modified result. Discussion questions follow same pattern
- `src/prompts/summary.ts`: showSummary() — Reuse pattern for post-discussion summary showing what will be generated
- `src/state/store.ts`: saveState()/loadState() with PersistedState — Extend with discussionAnswers, permissionsConfig keys
- `src/output/writer.ts`: writeOutputFiles() with dry-run support — Extend to generate CLAUDE.md, settings.json, docs/, rules/, onboarding summary
- `src/output/cleanup-tasks.ts`: generateCleanupTasks() line-builder pattern — Reuse for generateClaudeMarkdown(), generateSettingsJson(), generateOnboardingSummary()
- `src/shared/logger.ts`: log.step(), log.info(), log.warn() — Use for discussion phase milestones
- `src/pipeline/runner.ts`: Pipeline with graceful degradation — Smart re-scan reuses same pipeline with scanner filtering

### Established Patterns
- **Category-by-category walkthrough** with mandatory confirmation (locked order, no skip)
- **Confidence-driven UX**: LOW → text input, HIGH/MEDIUM → accept/edit select
- **@clack/prompts** for all terminal UX (p.text, p.select, p.multiselect, p.confirm)
- **picocolors** for terminal coloring
- **Dry-run**: accumulate filesToWrite array, preview without writing if dryRun flag set
- **State at** `.claude/skilltrees-state.json` — flat Record<string, unknown> keys
- **Graceful degradation**: scanner failures → warnings, not crashes

### Integration Points
- `src/cli.ts` action handler: After runWalkthrough(), insert runDiscussion() before writeOutputFiles()
- `src/state/types.ts`: Extend PersistedState with discussionAnswers, permissionsConfig, generatedFiles
- `src/output/writer.ts`: Add generation calls for CLAUDE.md, settings.json, docs/, rules/, onboarding summary
- `src/shared/types.ts`: Add DiscussionQuestion, DiscussionAnswer, PermissionRule, TrustLevel types
- `src/prompts/walkthrough.ts`: Extend WalkthroughResult with discussionAnswers field

</code_context>

<deferred>
## Deferred Ideas

- Configurable skill prefix (let users choose their own instead of /st:) — future enhancement
- Hook-based automatic re-scan when files change (HOOK-01 through HOOK-04) — Phase 5
- MCP server configuration and connection testing (MCP-01 through MCP-05) — Phase 6
- Convention drift detection alerting — Phase 5
- AST-level parsing for deeper reference file generation — v2 (ADV-01)

</deferred>

---

*Phase: 02-context-gathering-config-generation*
*Context gathered: 2026-03-11*
