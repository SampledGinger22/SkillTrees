# Claude-A-Repo

## What This Is

A CLI tool that onboards Claude Code onto any existing project by auto-scanning the repository and generating a complete suite of skills, agents, hooks, permissions, and project knowledge maps. The user runs a single init command and gets a fully autonomous engineering team: support agent, technical project manager, principal-level engineer, tester, QA, security analyst, and PR creator/reviewer — all configured for their specific codebase, stack, and workflow conventions.

## Core Value

Any developer can point Claude-A-Repo at an existing project and get a Claude Code environment that understands the codebase deeply enough to autonomously fix bugs, implement features, manage Jira tickets, create PRs, respond to CodeRabbit reviews, and enforce the project's own conventions — without manual configuration.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Auto-scan repo to detect stack, framework, structure, conventions, and dependencies
- [ ] Generate CLAUDE.md with project-specific rules, conventions, and constraints
- [ ] Generate skill files for workflows: /fix-bug, /add-feature, /add-integration, /document-changes, /review-pr, /create-pr
- [ ] Generate separate agent configs: support agent, TPM, principal engineer, tester, QA, security analyst, PR reviewer
- [ ] Detect branch naming and commit message conventions from git history; present to user for confirmation/override
- [ ] Configure default commit message structure and branch naming conventions in commit/push skill
- [ ] Map database schema (tables, relationships, indexes, constraints)
- [ ] Map application workflows (request flows, data pipelines, event chains, state machines)
- [ ] Map file structure with semantic annotations (not just directories — what each area does)
- [ ] Auto-refresh maps via hooks when project files change
- [ ] Integrate with Atlassian/Jira: read tickets, update status, add comments, link PRs
- [ ] Integrate with GitHub: create branches, open PRs, respond to reviews, monitor CodeRabbit
- [ ] Deploy background agent that watches PRs for CodeRabbit comments and auto-addresses feedback
- [ ] Security agent: OWASP code review, dependency vulnerability audit, secrets detection, infrastructure config checks
- [ ] Generate testing structure specifics (where tests live, naming conventions, framework config, coverage expectations)
- [ ] Spec crystallization skill: write behavioral spec (inputs, outputs, edge cases, failure modes) before implementing features
- [ ] Adversarial review agent: dedicated "find the flaw" reviewer separate from implementation agent
- [ ] Feedback integration loops: route reviewer feedback to correct phase (spec flaw, test gap, implementation bug)
- [ ] Convergence criteria: define "done" as "no reviewer can find meaningful issues" not just "tasks completed"
- [ ] Purity boundary mapping: identify pure vs effectful code during scan to guide safe refactoring
- [ ] Decision journal: track architectural decisions with rationale (ADR pattern) in project knowledge base
- [ ] Dependency impact analysis: before any change, map affected callers, consumers, and downstream effects
- [ ] Rollback playbooks: generate rollback strategy alongside each implementation
- [ ] Ticket lifecycle agent: analyze ticket quality, request missing acceptance criteria, link related tickets
- [ ] Wave-based parallel execution: run independent agent tasks in parallel based on dependency graphs
- [ ] Atomic git commits per task: each discrete change = one commit for bisect/revert capability
- [ ] Context engineering: structured project memory that persists across Claude sessions (state files, handoff docs)
- [ ] Session pause/resume with context handoff files
- [ ] Model profile system: quality/balanced/budget profiles for different agent roles
- [ ] Central CLI utility for state management, config resolution, scaffolding, and validation
- [ ] Ask user about project-specific skills, agents, or hooks they want based on unique dependencies
- [ ] Adaptive stack detection: generate stack-specific configs for any language/framework found in the repo
- [ ] Define what it means to fix a bug (analysis, validation, root cause, existing solutions, implementation, testing)
- [ ] Define what it means to add a feature (spec, design, implementation, testing, documentation, PR)
- [ ] Define what it means to add an integration (discovery, contract, implementation, error handling, testing)
- [ ] Define how to document changes (changelog, ADRs, inline comments, PR descriptions, Jira updates)
- [ ] Define how to split documentation (API docs, architecture docs, runbooks, onboarding guides)
- [ ] Enforce structural strategies: repository strategy, SOLID, clean code, DRY, separation of concerns
- [ ] Generate best practices document for the detected tech stack
- [ ] Mutation testing awareness: suggest mutation tests to verify test quality, not just coverage
- [ ] Frontmatter metadata on all generated artifacts for machine-parseable tracking

### Out of Scope

- Building a web UI or dashboard — this is CLI-only
- Runtime monitoring or APM — this is a development-time tool
- CI/CD pipeline creation — it configures Claude Code, not the build system
- Code generation from scratch — it onboards Claude onto existing projects, not greenfield
- Replacing CodeRabbit — it works alongside CR, not instead of it
- Multi-repo orchestration — one repo at a time

## Context

Claude Code supports CLAUDE.md files for project-level instructions, a .claude/ directory for settings/skills/agents, hooks that fire on tool calls and events, and MCP server integrations (including Atlassian). The tool generates all of these from a single scan.

The GSD (Get Shit Done) project provides proven patterns for context engineering, agent orchestration, state management, atomic execution, and wave-based parallelism that inform the architecture. VSDD (Verified Spec-Driven Development) provides the adversarial review, spec-first, and convergence methodology.

Target audience is open source — any Claude Code user should be able to run this on their project.

## Constraints

- **Runtime**: Must work within Claude Code's existing extension points (CLAUDE.md, .claude/, hooks, MCP)
- **Stack agnostic**: Must detect and adapt to any language, framework, or toolchain
- **No external services**: Background agent for CodeRabbit monitoring uses Claude Code hooks + polling, not a hosted service
- **Permissions**: Must generate safe default permission configs; never auto-allow destructive operations
- **Size**: Generated configs must stay within Claude Code's context limits; use file references, not inline dumps

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| CLAUDE.md + skill files (both) | Core rules in CLAUDE.md, workflow-specific logic in separate skill files for modularity | -- Pending |
| Scan + generate (not wizard) | Auto-detect everything possible, confirm with user — faster onboarding, less friction | -- Pending |
| Separate agents per role | Distinct agent configs invoked by skill commands, not one monolithic persona | -- Pending |
| Detect + confirm conventions | Infer from git history, present to user for override — best of both worlds | -- Pending |
| Auto-refresh maps via hooks | Hooks detect file changes and update maps automatically — always current | -- Pending |
| Background agent for CodeRabbit | Hooks + periodic polling until CR completes or drops comments | -- Pending |
| Adaptive stack detection | Generate stack-specific configs for whatever is found in the repo | -- Pending |
| Open source distribution | Public tool for any Claude Code user, not team-internal | -- Pending |
| All security scopes included | OWASP, dependency audit, secrets detection, infrastructure checks | -- Pending |
| GSD-inspired architecture | Wave parallelism, atomic commits, context engineering, model profiles from GSD patterns | -- Pending |
| VSDD-inspired methodology | Adversarial review, spec crystallization, convergence criteria, feedback loops from VSDD | -- Pending |

---
*Last updated: 2026-03-06 after initialization*
