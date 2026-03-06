# Project Research Summary

**Project:** SkillTrees (claude-a-repo)
**Domain:** CLI tool for codebase analysis and AI assistant configuration generation
**Researched:** 2026-03-06
**Confidence:** HIGH

## Executive Summary

SkillTrees is a CLI tool that scans existing codebases and generates project-specific Claude Code configurations: CLAUDE.md files, slash-command skills, multi-role agent configs, hooks, and integration setups. The established pattern for this type of tool is a pipeline architecture (detect -> scan -> analyze -> generate -> confirm -> write) using marker-file heuristics for stack detection, template-driven generation for output, and a confirm-before-write UX to earn user trust. The recommended stack is TypeScript on Node.js 22 LTS with Commander.js for CLI, fast-glob for file discovery, simple-git for history analysis, and Zod 4 for schema validation -- all lightweight, zero-or-few-dependency choices optimized for CLI startup speed.

The core competitive advantage is generating project-specific multi-agent teams (engineer, tester, QA, security, TPM) where each agent's instructions are tailored to the actual scanned codebase -- not generic templates. No existing tool does this. Secondary differentiators include database schema mapping, application workflow mapping, and auto-refresh hooks that keep AI context current as the codebase evolves. The competitive landscape (Rulefy, ai-doc-gen, Trail of Bits config, awesome-claude-code-toolkit) validates demand but reveals that existing tools either produce generic output or target only a single output format.

The dominant risk is CLAUDE.md token budget explosion: generated configs that consume too much of Claude's 200K context window before the user types anything. This must be addressed from Phase 1 by enforcing a 200-line / 2,000-token hard cap on root CLAUDE.md and pushing specialized knowledge into on-demand skill files. The second major risk is false-positive stack detection in polyglot repos, mitigated by weighted hierarchical detection with mandatory user confirmation. Both risks are Phase 1 concerns -- getting them wrong poisons every downstream feature.

## Key Findings

### Recommended Stack

The stack prioritizes CLI startup speed (under 25ms), minimal dependencies (~15 total), and native TypeScript/ESM support throughout. Every choice was validated against alternatives with clear rationale for rejection.

**Core technologies:**
- **TypeScript 5.8+ / Node.js 22 LTS:** Type safety for structured config generation; native ESM, `fs.glob`, `util.parseArgs`
- **Commander.js 14.x:** 18ms startup, zero dependencies, clean subcommand model for scan/generate/refresh/configure
- **@clack/prompts 1.1.x:** Minimal, beautiful interactive prompts for the detect-confirm-override workflow
- **fast-glob 3.x:** Fastest glob implementation; essential for scanning entire repositories
- **simple-git 3.32.x:** Git history analysis (commits, branches, diffs) without shelling out manually
- **Zod 4.x (zod/mini):** 6.5x faster than v3; validates generated config schemas; 10KB mini variant for CLI binary
- **tsup 8.5.x / Vitest 4.x:** Zero-config build and test with native TypeScript/ESM support
- **picocolors 1.x:** 2x faster than chalk, 6KB total for terminal colors

### Expected Features

**Must have (table stakes):**
- Auto-detect language/framework/stack from marker files
- Generate CLAUDE.md with project overview, build commands, conventions, structure
- Single-command initialization (`npx claude-a-repo init`)
- Detect and document project structure with semantic annotations
- Detect build/test/lint commands from package managers, Makefiles, CI configs
- Detect code and git conventions from existing code and history
- Generate core skill files (/fix-bug, /add-feature, /create-pr, /review-pr)
- Safe default permissions (.claude/settings.json with conservative deny rules)
- Dry-run/preview mode and idempotent re-runs
- Interactive confirmation of detected conventions before generation

**Should have (competitive differentiators):**
- Multi-agent generation (engineer, tester, QA, security, TPM) -- core differentiator
- Database schema mapping from ORM models
- Application workflow mapping (routes, events, pipelines)
- Auto-refresh hooks to keep maps current
- GitHub and Jira/Atlassian integration setup via MCP
- Model profile system (quality/balanced/budget tiers per agent role)

**Defer (v2+):**
- CodeRabbit monitoring agent, wave-based parallel execution, spec crystallization (VSDD)
- Adversarial review agent, dependency impact analysis, session pause/resume
- Decision journal/ADR generation

### Architecture Approach

The architecture follows a layered pipeline pattern with four distinct layers: CLI entry (thin command routing), orchestration (pipeline runner sequencing steps), scanners (independent, pluggable analysis modules), and generators (pure functions producing file content from scan data). Scanners and generators are separated by a strict boundary -- scanning collects data, generation produces output, and the user confirms in between. State persistence enables incremental refresh without full re-scans.

**Major components:**
1. **Pipeline Runner** -- orchestrates the detect-scan-analyze-generate-confirm-write sequence
2. **Scanner Registry** -- pluggable scanner modules (stack, conventions, schema, workflows, structure) that self-register based on marker-file applicability
3. **Generator Layer** -- template-driven generators for CLAUDE.md, skills, agents, hooks, permissions; pure functions with no side effects
4. **State Store** -- persists scan results and user overrides for incremental refresh and override preservation
5. **Integration Layer** -- optional Jira/GitHub/CodeRabbit clients isolated from core; generates MCP config rather than wrapping APIs directly

### Critical Pitfalls

1. **CLAUDE.md token budget explosion** -- Hard cap root CLAUDE.md at 200 lines / 2,000 tokens. Move specialized knowledge into on-demand skill files and subdirectory CLAUDE.md files. Measure token count during generation and warn if over budget.
2. **False positive stack detection** -- Use weighted hierarchical detection (root markers over nested). Cross-validate markers. Check source file counts. Always present results for user confirmation.
3. **Git convention misreads** -- Filter bot commits, weight recent history heavily, check for config files (.commitlintrc) before falling back to history analysis. Show confidence levels.
4. **Security permissions too permissive or restrictive** -- Generate stack-aware defaults. Deny network tools universally. Use "ask" mode for risky-but-sometimes-needed operations. Never allow force-push or .env access.
5. **Stale maps causing agent errors** -- Design maps with freshness timestamps. Use targeted hook-based refresh keyed to file patterns. Include manual refresh command as fallback.

## Implications for Roadmap

Based on combined research, the project has clear dependency chains that dictate phase ordering. The architecture's build order, the feature dependency graph, and the pitfall-to-phase mapping all converge on the same structure.

### Phase 1: Foundation and Core Scanner
**Rationale:** Everything depends on stack detection and file scanning. The architecture research confirms shared types, utilities, and the scanner layer must exist before anything else. Four of the seven critical pitfalls must be addressed here.
**Delivers:** Working CLI that scans a repo, detects stack/conventions/structure, and generates a size-budgeted CLAUDE.md with safe permission defaults.
**Addresses:** Stack auto-detection, file structure scan, git/code convention detection, CLAUDE.md generation, safe permissions, interactive confirmation, dry-run mode, idempotent re-runs.
**Avoids:** Token explosion (enforce 200-line cap), false positive detection (weighted heuristics + confirmation), convention misreads (bot filtering + recency weighting), permissive security (stack-aware deny-first defaults), secrets in output (.env exclusion).

### Phase 2: Skill and Template Generation
**Rationale:** Skills are prerequisite for agents (agents invoke skills). The template-driven generation pattern from architecture research should be fully established here before the more complex agent generation.
**Delivers:** Project-specific skill files (/fix-bug, /add-feature, /create-pr, /review-pr) and the template engine infrastructure that agents will reuse.
**Addresses:** Core skill generation, template system, skill registry pattern.
**Avoids:** Hardcoded template strings (use external template files from day one).

### Phase 3: Multi-Agent Generation
**Rationale:** This is the core differentiator. Requires stable skills (Phase 2) and robust scan data (Phase 1). The agent hierarchy and conflict resolution rules must be designed carefully per pitfall research.
**Delivers:** Separate agent configs for engineer, tester, QA, security, TPM -- each tailored to the scanned project with shared ground truth from CLAUDE.md.
**Addresses:** Multi-agent generation, agent hierarchy, conflict resolution, model profile system.
**Avoids:** Conflicting agent configs (explicit hierarchy, shared CLAUDE.md ground truth, contradiction testing).

### Phase 4: Deep Analysis (Schema and Workflow Mapping)
**Rationale:** Schema and workflow mapping depend on stack detection (to know which ORM/framework) and enhance agent generation. These are HIGH complexity features that should not block the core launch.
**Delivers:** Database schema maps from ORM models, application workflow maps (routes, events, pipelines), map storage with freshness metadata.
**Addresses:** Database schema mapping, workflow mapping, map store, staleness detection.
**Avoids:** Stale maps (build freshness timestamps and incremental update design from day one).

### Phase 5: Auto-Refresh and Hooks
**Rationale:** Auto-refresh requires maps to exist (Phase 4) and the hook generation infrastructure. The refresh command enables incremental updates without full re-scans.
**Delivers:** Hook-based auto-refresh of maps, incremental scan via git diff, refresh CLI command, state persistence for diffing.
**Addresses:** Auto-refresh hooks, incremental scanning, hook generation, state diff system.
**Avoids:** Full re-scan on every refresh (incremental diff-based approach), hook resource waste (targeted refresh keyed to file patterns).

### Phase 6: Integrations (GitHub, Jira, CodeRabbit)
**Rationale:** Integrations are optional features that layer on top of the core tool. They generate MCP config and skill files rather than wrapping APIs directly. Background agent patterns (CodeRabbit) should be attempted last due to resource exhaustion risks.
**Delivers:** GitHub MCP config and PR skills, Jira MCP config and ticket skills, CodeRabbit monitoring hooks with circuit breakers.
**Addresses:** GitHub integration, Jira integration, CodeRabbit monitoring, MCP server configuration.
**Avoids:** Background agent resource exhaustion (token budgets, circuit breakers, exponential backoff), API rate limit issues (webhooks over polling, conditional requests).

### Phase Ordering Rationale

- **Dependency-driven:** Stack detection feeds everything. Skills feed agents. Maps feed auto-refresh. This ordering follows both the feature dependency graph and the architecture build order.
- **Risk-front-loaded:** The four most critical pitfalls (token explosion, false detection, convention misreads, permissive security) are all Phase 1 concerns. Addressing them first prevents cascading errors.
- **Differentiator by Phase 3:** The core competitive advantage (project-specific multi-agent teams) is deliverable by Phase 3, giving early validation of the product's unique value.
- **Integrations last:** External service integration is the most volatile layer (API changes, auth complexity, rate limits). Isolating it to Phase 6 prevents it from blocking core features.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 3 (Multi-Agent Generation):** Agent hierarchy design and conflict resolution is novel territory with sparse documentation. Needs research into how multi-agent systems handle contradictory instructions.
- **Phase 4 (Schema/Workflow Mapping):** ORM model parsing across ecosystems (Prisma, TypeORM, SQLAlchemy, ActiveRecord, Entity Framework) is complex. Each ORM has different schema representation. Needs per-ORM research.
- **Phase 6 (Integrations):** MCP server configuration format, Jira Cloud auth flows, and CodeRabbit polling patterns all need API-level research.

Phases with standard patterns (skip research-phase):
- **Phase 1 (Foundation/Scanner):** Marker-file heuristic detection is extremely well-documented (GitHub Linguist, Dependabot, Renovate all use it). Commander.js CLI patterns are standard.
- **Phase 2 (Skill Generation):** Template-driven code generation is a solved problem (Yeoman, Angular CLI, Create React App).
- **Phase 5 (Auto-Refresh/Hooks):** Git hook patterns and file-watching strategies are well-established.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All libraries verified via npm with download counts, version numbers, and benchmark data. No speculative choices. |
| Features | MEDIUM-HIGH | Competitor analysis is thorough (Rulefy, ai-doc-gen, Trail of Bits, awesome-claude-code-toolkit). Feature gap analysis is solid. Some differentiators (wave-based parallelism, VSDD) lack validation of user demand. |
| Architecture | HIGH | Pipeline and plugin-registry patterns are proven by ESLint, Yeoman, oclif. Build order is well-reasoned with clear dependency chains. |
| Pitfalls | HIGH | Each pitfall is sourced from documented real-world failures (token budget issues, Jira rate limiting, GitHub API limits). Prevention strategies are actionable. |

**Overall confidence:** HIGH

### Gaps to Address

- **Monorepo handling:** Research identifies monorepos as a scaling concern but does not fully design the per-workspace config generation strategy. Needs attention during Phase 1 planning.
- **AST-level analysis scope:** Stack research mentions @swc/core and oxc-parser for potential AST analysis but does not determine when (if ever) AST parsing is needed vs. marker-file heuristics. Phase 4 planning should decide.
- **Template engine choice:** Architecture mentions Handlebars, EJS, and tagged template literals as options but does not recommend one. Phase 2 planning should decide.
- **npx one-shot viability:** Stack research notes keeping deps low for npx usage but does not validate whether the full dependency set (~15 packages) is acceptable for npx cold-start time. Should be tested during Phase 1.
- **User demand for v2+ features:** Features like VSDD spec crystallization, wave-based parallelism, and purity boundary mapping are theoretically valuable but have no validated user demand. Defer evaluation until post-launch feedback.

## Sources

### Primary (HIGH confidence)
- Commander.js npm/GitHub -- CLI framework selection, startup benchmarks
- Zod official docs -- v4 performance, mini variant for CLI
- TypeScript 5.8/5.9 announcements -- language feature verification
- Claude Code permissions documentation -- permission evaluation order, deny/ask/allow model
- CLAUDE.md token budget analysis -- 200-line/2,000-token community consensus
- GitHub API rate limiting docs -- 5,000 req/hr limit, conditional request patterns
- Jira Cloud rate limiting docs -- three-tier rate limit system

### Secondary (MEDIUM confidence)
- CLI framework comparison benchmarks -- startup time data (Commander vs Oclif vs Yargs)
- Trail of Bits claude-code-config -- competitor feature analysis
- ai-doc-gen, Rulefy, awesome-claude-code-toolkit -- competitor capabilities
- ESLint architecture docs -- plugin registry pattern validation
- Yeoman generator docs -- pipeline and scaffolding pattern validation

### Tertiary (LOW confidence)
- CodeRabbit review timing estimates (5-15 min for large PRs) -- based on blog post, not systematic measurement
- GSD multi-stack detection issue -- single GitHub issue as source

---
*Research completed: 2026-03-06*
*Ready for roadmap: yes*
