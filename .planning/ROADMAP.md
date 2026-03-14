# Roadmap: Claude-A-Repo

## Overview

Claude-A-Repo transforms from zero to a fully functional CLI tool across six phases. Phase 1 builds the scanning engine and CLI shell. Phase 2 adds the interactive discussion layer and generates the core outputs (CLAUDE.md, permissions). Phase 3 produces project-specific skill files. Phase 4 creates the multi-agent team (the core differentiator). Phase 5 adds deep analysis maps and auto-refresh hooks. Phase 6 wires up external integrations (GitHub, Jira, CodeRabbit) via MCP. Each phase delivers a coherent, testable capability that builds on the previous.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: CLI Foundation & Stack Detection** - Scanning engine that auto-detects stack, conventions, and structure from any repo (completed 2026-03-06)
- [x] **Phase 2: Context Gathering & Config Generation** - Interactive discussion, CLAUDE.md generation, permissions, and UX polish (completed 2026-03-11)
- [x] **Phase 3: Skill Generation** - Project-specific slash-command skill files for all core workflows (completed 2026-03-11)
- [ ] **Phase 4: Agent Generation** - Multi-agent team configs tailored to the scanned codebase
- [ ] **Phase 5: Deep Analysis & Auto-Refresh** - Schema/workflow maps, hooks for auto-refresh, and operational tooling
- [x] **Phase 6: Integrations & MCP** - GitHub, Jira, CodeRabbit integration via MCP server configuration (completed 2026-03-14)

## Phase Details

### Phase 1: CLI Foundation & Stack Detection
**Goal**: User can run the CLI on any existing repo and see accurate, confirmed detection of its stack, conventions, structure, and dependencies
**Depends on**: Nothing (first phase)
**Requirements**: SCAN-01, SCAN-02, SCAN-03, SCAN-04, SCAN-05, SCAN-06, SCAN-07, SCAN-08, SCAN-09, SCAN-10, SCAN-11, SCAN-12, SCAN-13, SCAN-14, SCAN-15, SCAN-16, SCAN-17, SCAN-18, SCAN-19, SCAN-20, UX-01, UX-02, UX-03, UX-06, UX-07
**Success Criteria** (what must be TRUE):
  1. User installs globally via npm and invokes the tool from within any repo
  2. Tool detects language, framework, build/test commands, and dependencies from marker files and presents results for user confirmation
  3. Tool detects commit message and branch naming conventions from git history (filtering bots, weighting recent commits) and presents for confirmation
  4. Tool maps file structure with semantic annotations, DB schema, application workflows, dependency graphs, and purity boundaries
  5. Tool detects UI patterns and recurring code patterns, identifies partial implementations, asks user whether to adopt as standard, and offers cleanup task creation for non-adherent code
  6. Tool gracefully degrades when scanners fail, applies project-type presets, performs test gap analysis, and detects deprecated deps/pending migrations
  7. User can run in dry-run/preview mode to see what would be generated without writing files
**Plans**: 5 plans

Plans:
- [ ] 01-01-PLAN.md — Project scaffolding, core types, scanner interface, pipeline runner, Claude Code plugin structure
- [ ] 01-02-PLAN.md — Stack detection scanner, dependency analyzer, test gap analyzer, project-type presets
- [ ] 01-03-PLAN.md — Git convention scanner, code convention scanner, pattern detector with partial analysis
- [ ] 01-04-PLAN.md — File structure mapper, schema detector, workflow detector, dependency graph, purity classifier
- [ ] 01-05-PLAN.md — Confirmation walkthrough, output writer, cleanup task generator, CLI wiring, dry-run mode

### Phase 2: Context Gathering & Config Generation
**Goal**: User completes an interactive discussion phase and receives a project-specific CLAUDE.md and safe permission config tailored to their codebase
**Depends on**: Phase 1
**Requirements**: DISC-01, DISC-02, DISC-03, DISC-04, DISC-05, DISC-06, DISC-07, DISC-08, CLMD-01, CLMD-02, CLMD-03, CLMD-04, CLMD-05, PERM-01, PERM-02, PERM-03, PERM-04, PERM-05, UX-04, UX-05
**Success Criteria** (what must be TRUE):
  1. Tool conducts a structured questioning phase that captures workflow patterns, org conventions, autonomy boundaries, tribal knowledge, and compliance/regulatory requirements (HIPAA, SOC2, PCI-DSS, GDPR, etc.)
  2. Tool generates a CLAUDE.md under 200 lines that includes project overview, build/test commands, code conventions, directory structure, constraints, and references to skill/agent files
  3. Tool generates .claude/settings.json with stack-aware conservative permissions that deny destructive operations and sensitive file access by default
  4. Discussion answers are incorporated into generated CLAUDE.md and will flow into skill/agent configs in later phases
  5. Re-running the tool on an already-configured repo merges intelligently without clobbering manual edits, and generates a post-init onboarding summary
**Plans**: 5 plans

Plans:
- [ ] 02-01-PLAN.md — Discussion types and interactive question categories (workflow, conventions, autonomy, tribal knowledge, compliance)
- [ ] 02-02-PLAN.md — Permission rule builder, sensitive file patterns, and idempotent merge logic
- [ ] 02-03-PLAN.md — CLAUDE.md generator with line budgets, reference docs, and scoped rule files
- [ ] 02-04-PLAN.md — settings.json generator with permission review UX and onboarding summary
- [ ] 02-05-PLAN.md — CLI wiring, re-run detection, state extension, and end-to-end integration

### Phase 3: Skill Generation
**Goal**: User gets a complete set of project-specific slash-command skill files that define structured workflows for bug fixes, features, integrations, PRs, reviews, documentation, specs, and health checks
**Depends on**: Phase 2
**Requirements**: SKIL-01, SKIL-02, SKIL-03, SKIL-04, SKIL-05, SKIL-06, SKIL-07, SKIL-08, SKIL-09, SKIL-10, METH-01, METH-05, METH-06, METH-07
**Success Criteria** (what must be TRUE):
  1. Tool generates skill files for /fix-bug, /add-feature, /add-integration, /create-pr, /review-pr, /document-changes, /spec, and /health -- each referencing the actual test framework, file paths, and conventions of the scanned project
  2. Each skill file defines a complete structured workflow (not just a prompt) with phases, checks, and expected outputs specific to the project
  3. Tool generates a human-readable runbook alongside each skill file and a best-practices document for the detected tech stack
  4. Skills enforce structural strategies (SOLID, DRY, separation of concerns) and include mutation testing suggestions in test-related workflows
  5. All generated skill artifacts include frontmatter metadata for machine-parseable tracking
**Plans**: 5 plans

Plans:
- [ ] 03-01-PLAN.md — Shared skill types, scaffold functions (buildSkillFile, buildRunbook), registry pattern, skill selection UX, state extension
- [ ] 03-02-PLAN.md — Implementation skill generators: /fix-bug, /add-feature, /add-integration, /spec
- [ ] 03-03-PLAN.md — Process skill generators: /create-pr, /review-pr, /document-changes, /health
- [ ] 03-04-PLAN.md — Best practices document generator, writer pipeline integration, CLI wiring, integration tests
- [ ] 03-05-PLAN.md — Gap closure: skill file merge marker wrapping for idempotent re-runs

### Phase 4: Agent Generation
**Goal**: User gets a multi-agent team (engineer, tester, QA, security, TPM, support, PR reviewer, adversarial reviewer) where each agent is tailored to the scanned project with explicit hierarchy and conflict resolution
**Depends on**: Phase 3
**Requirements**: AGNT-01, AGNT-02, AGNT-03, AGNT-04, AGNT-05, AGNT-06, AGNT-07, AGNT-08, AGNT-09, AGNT-10, AGNT-11, METH-02, METH-03, METH-04, OPS-03
**Success Criteria** (what must be TRUE):
  1. Tool generates separate agent configs for principal engineer, tester, QA, security analyst, TPM, customer support, PR reviewer, and adversarial reviewer -- each referencing the project's actual dependencies, test framework, conventions, and Jira project
  2. Agent configs define explicit hierarchy and shared ground truth (via CLAUDE.md) to prevent conflicting instructions between agents
  3. Adversarial review agent operates with a dedicated "find the flaw" mindset and routes findings to the correct phase (spec, test, or implementation)
  4. Each agent config specifies a model profile tier (quality/balanced/budget) and convergence criteria where "done" means no reviewer finds meaningful issues
  5. All agent artifacts include frontmatter metadata for machine-parseable tracking
**Plans**: 4 plans

Plans:
- [ ] 04-01-PLAN.md — Shared agent types (AgentName, ModelTier, ReviewSettings), AgentDefinition builder, tool allowlists, domain authority helper, review settings generator
- [ ] 04-02-PLAN.md — Quality-tier agent generators: principal engineer, security analyst, PR reviewer, adversarial reviewer
- [ ] 04-03-PLAN.md — Balanced and budget-tier agent generators: tester, QA, TPM, customer support
- [ ] 04-04-PLAN.md — Agent registry (generateAllAgents), GUIDE.md, writer pipeline integration, state extension, CLI wiring

### Phase 5: Deep Analysis & Auto-Refresh
**Goal**: User gets rich analysis maps (schema, workflows, dependencies, purity) that auto-refresh via skill phase instructions, plus operational tooling for session continuity, decision tracking, atomic commits, and CLI state management
**Depends on**: Phase 4
**Requirements**: DEEP-01, DEEP-02, DEEP-03, DEEP-04, DEEP-05, HOOK-01, HOOK-02, HOOK-03, HOOK-04, OPS-02, OPS-04, OPS-05, OPS-06
**Success Criteria** (what must be TRUE):
  1. Tool generates deep analysis maps: DB schema (tables, relationships, indexes, constraints), workflow traces (route to handler to service to DB), dependency impact maps (callers, consumers, coverage), and purity boundary classifications -- all with freshness timestamps
  2. Hooks detect file changes and trigger targeted, incremental map updates (not full re-scans) using diff-based comparison against previous state
  3. Convention drift detection alerts user when new code diverges from established conventions
  4. Tool provides session pause/resume with context handoff files, decision journal (ADR pattern), atomic git commit enforcement, and a central CLI utility for state management
**Plans**: 5 plans

Plans:
- [ ] 05-01-PLAN.md — Deepen scanner types (schema, workflow, dependency, purity) with rich analysis fields and shared map frontmatter builder
- [ ] 05-02-PLAN.md — Operational tooling generators: decision template (ADR), session continuity, commitlint template
- [ ] 05-03-PLAN.md — Map generators (4 domains), convention drift detection, refresh orchestration (full + incremental)
- [ ] 05-04-PLAN.md — CLI commands (status, refresh, journal), writer pipeline integration, state extension, CLAUDE.md session continuity
- [ ] 05-05-PLAN.md — Skill refresh instructions: add task-start and pre-push map refresh to skill generators

### Phase 6: Integrations & MCP
**Goal**: User gets working Git platform, ticketing, and review tool integrations via auto-configured MCP servers, with a platform-agnostic PR feedback agent that monitors and responds to any reviewer comments, plus instruction-driven wave-based parallelism
**Depends on**: Phase 5
**Requirements**: INTG-01, INTG-02, INTG-03, INTG-04, INTG-05, INTG-06, INTG-07, MCP-01, MCP-02, MCP-03, MCP-04, MCP-05, OPS-01
**Success Criteria** (what must be TRUE):
  1. Tool detects which MCP servers would be useful (GitHub from remote, Jira from ticket references, etc.), suggests additional ones based on project type, and walks user through connecting each with auth tokens and project IDs
  2. Tool generates working MCP server configs in .mcp.json and tests each connection before proceeding
  3. Tool generates skills that use Jira MCP to read/update tickets and GitHub MCP to create branches, open PRs, and respond to reviews
  4. Tool deploys a background PR feedback monitoring agent (hooks + polling) with circuit breaker, max retries, timeout, and exponential backoff that auto-addresses any reviewer feedback
  5. Wave-based parallel execution runs independent agent tasks simultaneously based on dependency graphs
**Plans**: 5 plans

Plans:
- [ ] 06-01-PLAN.md — Integration types, MCP server auto-detection, curated server list
- [ ] 06-02-PLAN.md — Integration discussion category, .mcp.json generator, connection testing
- [ ] 06-03-PLAN.md — PR feedback monitoring agent, Claude Code hook config for git push trigger
- [ ] 06-04-PLAN.md — Extend skill and agent generators with conditional MCP tool references
- [ ] 06-05-PLAN.md — Wave parallelism docs, writer pipeline integration, CLI wiring, state extension

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. CLI Foundation & Stack Detection | 5/5 | Complete   | 2026-03-06 |
| 2. Context Gathering & Config Generation | 5/5 | Complete   | 2026-03-11 |
| 3. Skill Generation | 4/5 | Gap closure   | 2026-03-11 |
| 4. Agent Generation | 0/4 | Not started | - |
| 5. Deep Analysis & Auto-Refresh | 4/5 | In Progress|  |
| 6. Integrations & MCP | 5/5 | Complete   | 2026-03-14 |
