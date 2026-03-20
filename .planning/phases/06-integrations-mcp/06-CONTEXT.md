# Phase 6: Integrations & MCP - Context

**Gathered:** 2026-03-13
**Status:** Ready for planning

<domain>
## Phase Boundary

User gets working Git platform, ticketing system, and PR review integrations via auto-configured MCP servers, with a background PR feedback agent that monitors and responds to any reviewer comments (human, CodeRabbit, or other AI tools). Includes wave-based parallel execution via instruction-driven agent parallelism. MCP setup happens as part of the main init flow.

</domain>

<decisions>
## Implementation Decisions

### MCP Setup Experience
- **Part of the main init flow** — MCP configuration happens during `skilltrees scan`, after discussion, before file generation. No separate command needed
- **Scaffold + prompt pattern** — Tool generates config scaffolding, then prompts user with step-by-step instructions for manual credential entry. User gets the option of interactive entry or manual fill-in
- **Always prompt for ticketing system** — Even if no Jira references detected, tool asks "What ticketing system does your team use?" with options
- **Always prompt for integrations** — Even with zero auto-detected integrations, tool prompts "Would you like to connect any external tools?" with examples
- **Broad platform support** — Tool detects and scaffolds for whatever Git platform is in use (GitHub, GitLab, Bitbucket, etc.), not just GitHub
- **Connection testing with retry** — On test failure, tool retries the prompt, auto-corrects syntax issues if possible, then informs the user on continued failure
- **Re-run: leave existing MCP configs untouched** — Manually configured MCP servers preserved on re-run, but included in generated reference files for agent/skill awareness
- **Online research for unknown servers** — When user specifies an MCP server the tool doesn't have a template for, it actively researches how to connect (MCP docs, API docs) and generates config from findings

### PR Feedback Monitoring Agent
- **Responds to any reviewer** — Not CodeRabbit-specific. Handles human reviewers, CodeRabbit, and other AI review tools (Codacy, SonarQube, etc.). Name: PR feedback agent, not CodeRabbit agent
- **Fully autonomous 3-round cycle** — Auto-fixes and pushes with explicit commit messages describing changes. No user approval needed within the 3 rounds
- **Polls API for review completion** — Agent polls the Git platform MCP/API to detect when reviews are done before acting. Does not rely on user to signal "reviews are in"
- **Waits for reviewer completion** — Must detect that CodeRabbit/CI tools have finished their review pass before attempting fixes, to avoid acting on partial feedback
- **Triggered on git push** — Claude Code hook fires on push, starts the monitoring loop
- **Manual trigger available** — User can invoke a single-round cleanup session against current PR comments at any time
- **Comments on PR on failure** — After max retries, agent comments directly on the PR with remaining unresolved items. No local summary files generated
- **Research other AI review tools** — During planning/research, investigate common CI/CD review tools (CodeRabbit, Codacy, SonarQube, Reviewdog, etc.) to ensure the polling/detection logic is broadly compatible

### Integration Scope & Suggestions
- **Curated list of known MCP servers** — Tool maintains a list of commonly-used MCP servers relevant to development workflows
- **Flat list, relevance-ordered** — No tier system. Most commonly used integrations listed first, with Git platform and review tooling at top (they power the autonomous PR feedback loop)
- **User can add custom entries** — Beyond the curated list, user can specify arbitrary MCP servers
- **Online research for custom entries** — Tool actively looks up how to connect to user-specified servers, generates config from findings rather than placeholder scaffolding
- **Prompt with examples even when nothing detected** — "Would you like to connect any external tools?" with example list, always shown

### Wave-Based Parallel Execution (OPS-01)
- **Instruction-driven, not infrastructure** — No custom task runner. Generated skills and agents include instructions telling Claude when tasks are independent and can be parallelized using native agent spawning
- **Dependency graph from scan** — Task dependency relationships derived during scanning, documented in generated artifacts so Claude knows what depends on what
- **Claude's native concurrency standards** — No custom concurrency limits. Claude manages parallelism per its own agent spawning capabilities
- **Per-agent output with rollup summary** — Each agent produces its own findings; results roll up into a summary section in the PR or task completion output

### Claude's Discretion
- Exact MCP server curated list composition and ordering
- Polling interval and backoff strategy for review completion detection
- Hook configuration details for git push trigger
- Dependency graph format and where it's stored in generated output
- How online research for unknown MCP servers is implemented (web search, doc fetching)
- Internal prompt structure for the PR feedback agent
- How wave parallelism instructions are worded in skills/agents
- Connection test implementation per platform (what constitutes a successful test)

</decisions>

<specifics>
## Specific Ideas

- The PR feedback agent being platform-agnostic (not CodeRabbit-specific) is the key design choice — it handles any reviewer, making it valuable even for teams that don't use CodeRabbit
- Online research for unknown MCP servers is ambitious but delivers massive UX value — the user says "I use Linear" and gets a working config, not a placeholder
- Always prompting for integrations even when none detected ensures the tool captures manual workflows that don't leave code artifacts (e.g., team uses Jira but no ticket refs in commits)
- Commenting on the PR itself (rather than local files) on failure keeps everything visible to the team and creates a paper trail
- Instruction-driven parallelism avoids building a task runner while still enabling Claude to work efficiently — the dependency graph tells it what's safe to parallelize
- The 3-round autonomous fix cycle with explicit commit messages creates a clear audit trail of what the agent changed and why

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/output/generators/settings-json.ts`: Generates `{ permissions }` — extend with `mcp.servers` block
- `src/output/merge.ts`: `mergeSettingsJson()` preserves non-SkillTrees keys — existing MCP configs survive re-runs
- `src/output/generators/agents/tools.ts`: `AGENT_TOOLS` record — add MCP tool names conditionally
- `src/output/generators/agents/tpm.ts`: References `discussion.conventions.ticketWorkflow` — enrich with Jira MCP
- `src/output/generators/agents/pr-reviewer.ts`: Read-only agent — grant Git platform MCP tool for PR context
- `src/output/generators/skills/create-pr.ts`: Submit phase — add PR feedback agent trigger post-push
- `src/output/generators/skills/review-pr.ts`: Report phase — reference MCP-based review tool access
- `src/output/generators/skills/add-integration.ts`: Discover→Contract→Implement→Harden→Deliver pattern — template for MCP setup workflow
- `src/output/generators/skills/shared.ts`: `buildFrontmatter()`, `projectReferences()`, `buildStackArray()` — reuse for integration skill generators
- `src/output/generators/reference-docs.ts`: Generates `.claude/docs/` — add `integrations/` subdirectory
- `src/output/generators/decision-template.ts`: Already includes `integration` domain in ADR template
- `src/prompts/discussion/types.ts`: `DiscussionResult` — extend with `integrations` category
- `src/prompts/discussion/categories/permissions.ts`: Permission review flow — pattern for MCP server authorization prompts
- `src/shared/permissions.ts`: `PermissionConfig` with allow/deny specifiers — extend with MCP specifiers
- `src/state/types.ts`: `PersistedState` — extend with MCP metadata
- `src/cli.ts`: Commander.js CLI — init flow integration point
- `src/output/generators/best-practices/`: `TECH_ENTRIES` detect/template pattern — reuse for MCP server detection

### Established Patterns
- **Generator function signature**: `(walkthrough, discussion) => GeneratedFile[]` — MCP generators follow this
- **Line-builder pattern**: `lines: string[]` → `lines.join('\n')` for content assembly
- **Conditional generation**: Only include sections when relevant data exists
- **Merge markers**: `<!-- skilltrees:generated -->` for idempotent re-runs on markdown files
- **Key-level merge**: `mergeSettingsJson()` for JSON files — MCP configs preserved
- **Discussion category pattern**: Interface + questions array + runner function per category
- **TECH_ENTRIES pattern**: `{ detect, template }` pairs for extensible detection

### Integration Points
- `src/cli.ts`: Add MCP setup step to scan pipeline between discussion and file generation
- `src/prompts/discussion/types.ts`: Add `IntegrationAnswers` to `DiscussionResult`
- `src/prompts/discussion/categories/`: Add `integrations.ts` category
- `src/output/generators/settings-json.ts`: Extend to generate `mcp.servers` config block
- `src/output/generators/agents/tools.ts`: Conditionally add MCP tool names per agent
- `src/output/generators/skills/create-pr.ts`: Add post-push PR feedback agent trigger
- `src/output/generators/reference-docs.ts`: Generate `.claude/docs/integrations/` per-server docs
- `src/state/types.ts`: Extend with `mcpServers`, `integrationAnswers` fields
- `src/output/writer.ts`: Add MCP config generation and integration doc generation to pipeline

</code_context>

<deferred>
## Deferred Ideas

- AST-level code parsing for deeper component detection (ADV-01) — v2
- Monorepo per-workspace scanning and generation (ADV-02) — v2
- Cross-service dependency mapping for microservice architectures (ADV-03) — v2
- Configurable skill prefix (let users choose instead of /st:) — future enhancement
- Pre-commit hook enforcement for atomic commits (opt-in for compliance projects) — future enhancement
- Auto-updating MCP server templates from a registry — future enhancement (conflicts with offline-first constraint)
- Multi-PR monitoring (watching several PRs simultaneously) — future enhancement if demand exists

</deferred>

---

*Phase: 06-integrations-mcp*
*Context gathered: 2026-03-13*
