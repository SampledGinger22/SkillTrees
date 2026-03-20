# Phase 4: Agent Generation - Context

**Gathered:** 2026-03-12
**Status:** Ready for planning

<domain>
## Phase Boundary

User gets a multi-agent team (principal engineer, tester, QA, security analyst, TPM, customer support, PR reviewer, adversarial reviewer) where each agent is tailored to the scanned project with explicit hierarchy, conflict resolution, convergence criteria, and configurable review settings. Agent configs are Claude Code-native markdown files in `.claude/agents/`.

</domain>

<decisions>
## Implementation Decisions

### Agent Team Composition
- **All 8 agents always generated** — No selection UX. Every project gets the full team
- **Scan-driven suggestions beyond base 8** — Tool analyzes scan results and suggests additional scope/focus per agent (e.g., "Jira refs detected → TPM agent gets ticket management focus", "No DB found → security agent skips DB audit scope", "React detected → engineer agent gets component pattern awareness")
- **Full coverage by default** — Goal is thorough, efficient coverage with every agent contributing meaningfully

### Agent File Format
- **Standard Claude Code convention** — `.claude/agents/st-{name}.md` with YAML frontmatter + markdown body
- **Frontmatter fields:** `name`, `description`, `tools`, `model` (Claude Code native) plus custom fields: `generated-by`, `generated-at`, `stack`, `project-type`, `requires`
- **Body is the system prompt** — Structured workflow/checklist that guides the agent's behavior, referencing project-specific paths, conventions, and skills
- **Single GUIDE.md for all agents** — `.claude/agents/GUIDE.md` explains when/how to invoke each agent and what to expect. No per-agent companion docs

### Authority Hierarchy & Conflict Resolution
- **Domain authority model** — Each agent is authoritative in its domain:
  - Security agent wins on security decisions
  - QA agent wins on quality/acceptance criteria
  - Engineer wins on implementation approach
  - TPM wins on priority/scheduling
  - Conflicts across domains escalate to user
- **Shared ground truth via CLAUDE.md** — All agents reference CLAUDE.md + `.claude/docs/` as canonical rules. No agent can contradict those files. Agent configs extend but never override the base layer
- **Cross-domain: flag and defer** — When an agent identifies an issue outside its domain, it notes it in output and tags the relevant agent. Does not act on it
- **Agents aware of each other's output** — PR reviewer sees security findings, engineer sees tester recommendations, etc. Cross-visibility enables informed decisions

### Adversarial Review Workflow
- **PR-focused trigger** — Adversarial reviewer engages as part of the PR creation/review workflow, pre-push. Runs automatically at the end of /st:create-pr before the push step
- **3-round fixed cap (internal)** — Implement → adversarial review → fix findings → re-review. Max 3 rounds, then surfaces remaining issues to user
- **3-round external cycle** — After push, if CodeRabbit or another GitHub reviewer leaves findings, adversarial reviewer runs another 3-round cycle addressing that external feedback
- **User-configured convergence bar** — During discussion phase, user sets what severity level blocks convergence. Stored in review settings
- **Auto-categorize and route findings** — Each finding tagged as spec-flaw, test-gap, implementation-bug, or convention-violation. Routed to the relevant phase/agent automatically

### Model Profile Defaults
- **Quality tier:** Principal Engineer, Adversarial Reviewer, Security Analyst, PR Reviewer
- **Balanced tier:** Tester, QA
- **Budget tier:** TPM, Customer Support
- **Budget agents get crystal-clear prompts** — More explicit structure, less ambiguity to compensate for lighter model reasoning
- **All agents get rich prompts** — Same depth of project references and cross-references regardless of tier, but budget-tier prompts are more explicitly structured with less room for interpretation
- **Post-generation override only** — Default tiers baked into generated configs. Users tweak via settings JSON, not during discussion
- **TLDR instructions in settings file or associated doc** — Brief explanation of tiers and how to change them, no interactive cost/quality presentation

### Review Settings
- **Configurable review settings in a settings file** — Review thresholds, round caps, severity definitions, routing preferences stored as tweakable config rather than hardcoded in agent prompts
- **Includes:** convergence severity threshold, max internal rounds, max external rounds, auto-route enabled/disabled, meaningful-issue definition
- **Easy to tweak** without regenerating agent configs

### Claude's Discretion
- Agent dependency graph and execution ordering for thoroughness/efficiency
- Context management strategy across agents (how to keep context lean while being thorough)
- Exact tool allowlists per agent
- Internal prompt structure and instruction wording
- Review settings file location and format (new file vs section in existing state)
- How agents reference each other's output (shared file, state, or direct reference)
- GUIDE.md structure and content depth

</decisions>

<specifics>
## Specific Ideas

- Budget-tier agents (TPM, Support) need instructions so explicit that a lighter model can't misinterpret them — structured checklists, concrete examples, no ambiguity
- Review settings as a separate config makes it easy to tweak development/review processes without touching agent definitions
- Agents should feel like a coordinated team, not 8 independent tools — cross-visibility and domain authority create natural collaboration
- The adversarial reviewer's value is in catching things before external reviewers do — the 3+3 round model (internal then external) means fewer CodeRabbit back-and-forths
- PR Reviewer at quality tier because it's a large lift — understanding full changesets, convention adherence, and cross-file impact requires strong reasoning

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/output/generators/skills/shared.ts`: buildFrontmatter(), projectReferences(), structuralStrategyLines(), buildStackArray(), inferProjectType() — All reusable for agent generation with adapted frontmatter fields
- `src/output/generators/skills/index.ts`: SKILL_GENERATORS registry pattern — Agent generators can follow the same `Record<AgentName, GeneratorFn>` dispatch pattern
- `src/output/writer.ts`: writeOutputFiles() with GeneratedFile[] accumulation — Agent files add to the same output array
- `src/output/merge.ts`: mergeMarkedContent() with `<!-- skilltrees:generated -->` markers — Apply to agent files for idempotent re-runs
- `src/prompts/discussion/types.ts`: DiscussionResult with workflow, conventions, autonomy, tribal, compliance — All consumed by agent generators for project-specific config
- `src/prompts/discussion/categories/autonomy.ts`: shouldDo/shouldNotDo/trustLevel/customBoundaries — Directly informs agent permission boundaries
- `src/shared/permissions.ts`: TrustLevel, PermissionConfig, buildPermissions() — Reference for agent tool access decisions
- `src/output/generators/best-practices/`: TECH_ENTRIES pattern with detect/template pairs — Reuse for scan-driven agent scope suggestions

### Established Patterns
- **Generator function signature**: `(walkthrough: WalkthroughResult, discussion: DiscussionResult) => GeneratedFile[]`
- **Frontmatter**: YAML between `---` markers with generation metadata
- **Conditional generation**: Only include sections when relevant data exists
- **Line-builder pattern**: `lines: string[]` → `lines.join('\n')` for content assembly
- **Merge markers**: `<!-- skilltrees:generated -->` for idempotent re-runs
- **State persistence**: Flat keys in `.claude/skilltrees-state.json`

### Integration Points
- `src/cli.ts`: Agent generation calls added to writeOutputFiles() pipeline after skill generation
- `src/state/types.ts`: Extend PersistedState with `generatedAgents: string[]`, review settings reference
- `src/output/writer.ts`: Add agent file generation alongside existing generators
- `src/shared/types.ts`: Add AgentName, AgentConfig, ReviewSettings, ModelTier types
- `skills/st-create-pr/SKILL.md`: Update to reference adversarial review step pre-push
- `skills/st-review-pr/SKILL.md`: Update to reference agent cross-visibility
- `skills/st-health/SKILL.md`: Expand with agent consistency checks (deferred from Phase 3)

</code_context>

<deferred>
## Deferred Ideas

- Hook-based auto-refresh of agent configs when project changes — Phase 5
- Wave-based parallel execution of independent agent tasks (OPS-01) — Phase 6
- MCP server references in agent configs (Jira for TPM, GitHub for PR reviewer) — Phase 6
- Session pause/resume context handoff for agent state — Phase 5
- Decision journal (ADR pattern) integration with TPM agent — Phase 5
- Atomic git commit enforcement in engineer agent — Phase 5
- CodeRabbit background monitoring agent (hooks + polling) — Phase 6
- Configurable skill prefix (let users choose instead of /st:) — future enhancement

</deferred>

---

*Phase: 04-agent-generation*
*Context gathered: 2026-03-12*
