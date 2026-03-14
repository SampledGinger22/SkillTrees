# Requirements: Claude-A-Repo

**Defined:** 2026-03-06
**Core Value:** Any developer can point Claude-A-Repo at an existing project and get a Claude Code environment that autonomously fixes bugs, implements features, manages tickets, creates PRs, and enforces conventions — without manual configuration.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Scanning & Detection

- [x] **SCAN-01**: Tool auto-detects language, framework, and tech stack from marker files (package.json, go.mod, Cargo.toml, pom.xml, requirements.txt, etc.)
- [x] **SCAN-02**: Tool maps file/directory structure with semantic annotations (what each area does, not just a tree)
- [x] **SCAN-03**: Tool detects commit message conventions from git history (conventional commits, ticket prefixes, scope patterns)
- [x] **SCAN-04**: Tool detects branch naming conventions from git history (feature/*, fix/*, etc.)
- [x] **SCAN-05**: Tool detects code conventions from existing code (naming style, import patterns, error handling, file organization)
- [x] **SCAN-06**: Tool detects build, test, and lint commands from package managers, Makefiles, and CI configs
- [x] **SCAN-07**: Tool detects ORM/database models and maps schema (tables, relationships, indexes, constraints)
- [x] **SCAN-08**: Tool traces application workflows (routes to handlers to services to DB; event chains, state machines)
- [x] **SCAN-09**: Tool maps function/module dependency graph for impact analysis (callers, consumers, downstream effects)
- [x] **SCAN-10**: Tool identifies pure vs effectful code boundaries to guide safe refactoring
- [x] **SCAN-11**: Tool presents all detected conventions to user for confirmation or override before generating configs
- [x] **SCAN-12**: Tool filters bot commits and weighs recent history when detecting git conventions
- [x] **SCAN-13**: Tool detects UI patterns (component structure, styling approach, layout conventions) and other recurring code patterns across the repo
- [x] **SCAN-14**: Tool identifies partially-implemented patterns (e.g., pattern used in 60% of files but not the rest)
- [x] **SCAN-15**: For partial patterns, tool asks user if it's intentional and whether to adopt it as the standard going forward
- [x] **SCAN-16**: If user adopts a partial pattern as standard, tool offers to create cleanup tasks for non-adherent code
- [x] **SCAN-17**: Tool gracefully degrades when a scanner fails — skips that area with a warning instead of failing the whole init
- [x] **SCAN-18**: Tool applies project-type presets after detection (API, UI app, CLI, data pipeline) to adjust emphasis across agents and skills
- [x] **SCAN-19**: Tool performs test gap analysis — identifies code areas with no test coverage and feeds priorities into tester agent
- [x] **SCAN-20**: Tool detects pending migrations, deprecated dependencies, and version mismatches to prevent Claude from using outdated patterns

### Discussion & Context Gathering

- [x] **DISC-01**: Tool conducts a questioning phase after scanning to gather operational context static analysis can't detect
- [x] **DISC-02**: Tool asks about team workflow patterns (code review process, deployment cadence, testing cycles)
- [x] **DISC-03**: Tool asks about org-specific conventions (approval processes, ticket workflows, naming standards not in code)
- [x] **DISC-04**: Tool asks how the developer currently handles bug fixes, feature implementation, and incidents
- [x] **DISC-05**: Tool asks what Claude should and shouldn't do autonomously (boundaries of autonomous action)
- [x] **DISC-06**: Tool captures tribal knowledge (undocumented patterns, gotchas, historical context)
- [x] **DISC-07**: Tool incorporates discussion answers into generated CLAUDE.md, skills, and agent configs
- [x] **DISC-08**: Tool asks about compliance and regulatory requirements (HIPAA, SOC2 Type 2, PCI-DSS, GDPR, etc.) and incorporates into security agent config and code review rules

### MCP Discovery & Setup

- [x] **MCP-01**: Tool detects which MCP servers would be useful based on scan results (Atlassian if Jira refs found, GitHub if remote detected, etc.)
- [x] **MCP-02**: Tool suggests additional MCP servers based on project type and workflow (database, Slack, Gmail, Google Drive, etc.)
- [x] **MCP-03**: Tool walks user through connecting each MCP server (auth tokens, project IDs, workspace URLs)
- [x] **MCP-04**: Tool generates MCP server configs in .claude/settings.json
- [x] **MCP-05**: Tool tests each MCP connection to verify it works before proceeding

### CLAUDE.md Generation

- [x] **CLMD-01**: Tool generates project-specific CLAUDE.md with rules, conventions, and constraints
- [x] **CLMD-02**: Generated CLAUDE.md stays under 200 lines / 2,000 tokens (overflow goes to skill files and reference docs)
- [x] **CLMD-03**: CLAUDE.md includes project overview, build/test commands, code conventions, directory structure, key constraints
- [x] **CLMD-04**: CLAUDE.md references skill files and agent configs by path for on-demand loading
- [x] **CLMD-05**: CLAUDE.md includes detected branch naming and commit message conventions as enforced rules

### Skill Generation

- [x] **SKIL-01**: Tool generates /fix-bug skill defining: analysis, validation, root cause identification, existing solution search, implementation, testing, documentation
- [x] **SKIL-02**: Tool generates /add-feature skill defining: spec, design, implementation, testing, documentation, PR creation
- [x] **SKIL-03**: Tool generates /add-integration skill defining: discovery, contract definition, implementation, error handling, testing
- [x] **SKIL-04**: Tool generates /create-pr skill defining: branch creation, commit structure, PR description, reviewer assignment, Jira linking
- [x] **SKIL-05**: Tool generates /review-pr skill defining: code review checklist, security checks, convention adherence, feedback format
- [x] **SKIL-06**: Tool generates /document-changes skill defining: changelog format, ADR creation, inline comments, PR descriptions, Jira updates
- [x] **SKIL-07**: Tool generates /spec skill defining: behavioral spec creation (inputs, outputs, edge cases, failure modes) before implementation
- [x] **SKIL-08**: Tool generates /health skill that validates MCP connections, map freshness, permission config, and agent consistency
- [x] **SKIL-09**: All generated skills are project-specific (reference actual test framework, actual file paths, actual conventions)
- [x] **SKIL-10**: Tool generates runbook (human-readable process doc) alongside each skill file

### Agent Generation

- [x] **AGNT-01**: Tool generates principal engineer agent config (implementation, architecture decisions, code quality)
- [x] **AGNT-02**: Tool generates tester agent config (test writing, coverage analysis, test strategy)
- [x] **AGNT-03**: Tool generates QA agent config (acceptance testing, edge case validation, regression checking)
- [x] **AGNT-04**: Tool generates security agent config (OWASP code review, dependency audit, secrets detection, infrastructure checks)
- [x] **AGNT-05**: Tool generates TPM agent config (ticket management, priority assessment, scope tracking, Jira integration)
- [x] **AGNT-06**: Tool generates customer support agent config (issue triage, reproduction, user communication)
- [x] **AGNT-07**: Tool generates PR reviewer agent config (code review, convention checking, CR feedback response)
- [x] **AGNT-08**: Tool generates adversarial review agent config (dedicated "find the flaw" reviewer, separate from implementation)
- [x] **AGNT-09**: All agent configs are project-specific (reference actual dependencies, test framework, Jira project, conventions)
- [x] **AGNT-10**: Agent configs define explicit hierarchy and shared ground truth to prevent conflicts between agents
- [x] **AGNT-11**: Each agent config specifies which model profile tier to use (quality/balanced/budget)

### Permissions & Safety

- [x] **PERM-01**: Tool generates .claude/settings.json with safe default permissions (conservative deny rules)
- [x] **PERM-02**: Permissions are stack-aware (allow legitimate build commands for detected stack)
- [x] **PERM-03**: Tool denies destructive operations by default (rm -rf, force push, drop tables)
- [x] **PERM-04**: Tool denies reading sensitive files by default (.env, *.pem, *.key, secrets/)
- [x] **PERM-05**: User can override any permission during interactive confirmation

### Deep Analysis

- [x] **DEEP-01**: Database schema maps include table definitions, column types, relationships (FK/joins), indexes, and constraints
- [x] **DEEP-02**: Workflow maps trace full request lifecycle (HTTP route to handler to service to DB call to response)
- [x] **DEEP-03**: Dependency impact maps show for any function/file: direct callers, transitive consumers, test coverage
- [x] **DEEP-04**: Purity boundary maps classify modules as pure (safe to refactor) or effectful (side effects, external I/O)
- [x] **DEEP-05**: All maps include freshness timestamps for staleness detection

### Integrations

- [x] **INTG-01**: Tool auto-detects GitHub remote and configures GitHub MCP server connection
- [x] **INTG-02**: Tool detects Jira project references and configures Atlassian MCP server connection
- [x] **INTG-03**: Tool generates skills that use Jira MCP to read tickets, update status, add comments, link PRs
- [x] **INTG-04**: Tool generates skills that use GitHub MCP to create branches, open PRs, respond to reviews
- [x] **INTG-05**: Tool deploys background agent (hooks + polling) that monitors PRs for CodeRabbit comments
- [x] **INTG-06**: CodeRabbit agent auto-addresses CR feedback until CR completes without comments or drops its comments
- [x] **INTG-07**: CodeRabbit agent has circuit breaker (max retries, timeout, exponential backoff)

### Auto-Refresh & Hooks

- [x] **HOOK-01**: Tool generates hooks that detect file changes and trigger targeted map updates (not full re-scans)
- [x] **HOOK-02**: Hook-triggered updates use incremental diffing against previous scan state
- [x] **HOOK-03**: Convention drift detection alerts user when new code diverges from established conventions
- [x] **HOOK-04**: All hooks include freshness timestamps on updated artifacts

### Methodology & Workflow

- [x] **METH-01**: Spec crystallization: /spec skill writes behavioral spec before any feature implementation begins
- [x] **METH-02**: Adversarial review: dedicated agent reviews with "find the flaw" mindset after implementation
- [x] **METH-03**: Convergence criteria: "done" defined as "no reviewer can find meaningful issues" not "tasks completed"
- [x] **METH-04**: Feedback integration: reviewer findings route to correct phase (spec flaw returns to spec, test gap to tests, code bug to implementation)
- [x] **METH-05**: Structural strategy enforcement: SOLID, clean code, DRY, separation of concerns checked during review
- [x] **METH-06**: Best practices document generated for the detected tech stack
- [x] **METH-07**: Mutation testing suggestions included in test agent's workflow

### Operations

- [x] **OPS-01**: Wave-based parallel execution runs independent agent tasks simultaneously based on dependency graphs
- [x] **OPS-02**: Session pause/resume generates context handoff files for resuming work across sessions
- [x] **OPS-03**: Model profile system allows quality/balanced/budget assignment per agent role
- [x] **OPS-04**: Decision journal tracks architectural decisions with rationale (ADR pattern)
- [x] **OPS-05**: Atomic git commits per task (each discrete change = one commit for bisect/revert)
- [x] **OPS-06**: Central CLI utility for state management, config resolution, scaffolding, and validation

### UX & Distribution

- [x] **UX-01**: Tool installs globally as a Claude Code skill (available in any repo via /claude-a-repo or similar)
- [x] **UX-02**: User invokes the skill from within any repo to init that project
- [x] **UX-03**: Dry-run / preview mode shows all files that will be generated before writing
- [x] **UX-04**: Idempotent re-runs detect existing configs and merge intelligently without clobbering manual edits
- [x] **UX-05**: Post-init onboarding summary markdown doc summarizing everything configured
- [x] **UX-06**: User can add custom skills, agents, or hooks during init based on project-specific needs
- [x] **UX-07**: Global install via npm (npm install -g claude-a-repo) that registers skill in ~/.claude/

## v2 Requirements

### Advanced Analysis

- **ADV-01**: AST-level code parsing for deeper component detection (React/Vue/Angular components)
- **ADV-02**: Monorepo per-workspace scanning and generation
- **ADV-03**: Cross-service dependency mapping for microservice architectures

### Extended Methodology

- **EXT-01**: Formal verification integration (property-based testing suggestions)
- **EXT-02**: Rollback playbook generation alongside each implementation
- **EXT-03**: Incident response playbook generation based on detected infrastructure

## Out of Scope

| Feature | Reason |
|---------|--------|
| Web UI / dashboard | CLI tool — massively increases scope, CLI users prefer CLI |
| CI/CD pipeline generation | This configures Claude Code, not the build system — detect and document existing CI instead |
| Multi-repo orchestration | Run once per repo — cross-repo dependencies are a different problem |
| Runtime monitoring / APM | Dev-time configuration tool, not observability platform |
| Code generation from scratch | Onboards Claude onto existing projects — use scaffolding tools for greenfield |
| Auto-updating skills from cloud | Creates external dependency, breaks offline usage, trust/security concerns |
| Real-time convention enforcement | That's linting's job — detect linters, document rules, don't re-implement |
| LLM-agnostic output (Cursor, Copilot) | Claude Code is the target — other tools handle other assistants |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SCAN-01 | Phase 1 | Complete |
| SCAN-02 | Phase 1 | Complete |
| SCAN-03 | Phase 1 | Complete |
| SCAN-04 | Phase 1 | Complete |
| SCAN-05 | Phase 1 | Complete |
| SCAN-06 | Phase 1 | Complete |
| SCAN-07 | Phase 1 | Complete |
| SCAN-08 | Phase 1 | Complete |
| SCAN-09 | Phase 1 | Complete |
| SCAN-10 | Phase 1 | Complete |
| SCAN-11 | Phase 1 | Complete |
| SCAN-12 | Phase 1 | Complete |
| SCAN-13 | Phase 1 | Complete |
| SCAN-14 | Phase 1 | Complete |
| SCAN-15 | Phase 1 | Complete |
| SCAN-16 | Phase 1 | Complete |
| SCAN-17 | Phase 1 | Complete |
| SCAN-18 | Phase 1 | Complete |
| SCAN-19 | Phase 1 | Complete |
| SCAN-20 | Phase 1 | Complete |
| UX-01 | Phase 1 | Complete |
| UX-02 | Phase 1 | Complete |
| UX-03 | Phase 1 | Complete |
| UX-06 | Phase 1 | Complete |
| UX-07 | Phase 1 | Complete |
| DISC-01 | Phase 2 | Complete |
| DISC-02 | Phase 2 | Complete |
| DISC-03 | Phase 2 | Complete |
| DISC-04 | Phase 2 | Complete |
| DISC-05 | Phase 2 | Complete |
| DISC-06 | Phase 2 | Complete |
| DISC-07 | Phase 2 | Complete |
| DISC-08 | Phase 2 | Complete |
| CLMD-01 | Phase 2 | Complete |
| CLMD-02 | Phase 2 | Complete |
| CLMD-03 | Phase 2 | Complete |
| CLMD-04 | Phase 2 | Complete |
| CLMD-05 | Phase 2 | Complete |
| PERM-01 | Phase 2 | Complete |
| PERM-02 | Phase 2 | Complete |
| PERM-03 | Phase 2 | Complete |
| PERM-04 | Phase 2 | Complete |
| PERM-05 | Phase 2 | Complete |
| UX-04 | Phase 2 | Complete |
| UX-05 | Phase 2 | Complete |
| SKIL-01 | Phase 3 | Complete |
| SKIL-02 | Phase 3 | Complete |
| SKIL-03 | Phase 3 | Complete |
| SKIL-04 | Phase 3 | Complete |
| SKIL-05 | Phase 3 | Complete |
| SKIL-06 | Phase 3 | Complete |
| SKIL-07 | Phase 3 | Complete |
| SKIL-08 | Phase 3 | Complete |
| SKIL-09 | Phase 3 | Complete |
| SKIL-10 | Phase 3 | Complete |
| METH-01 | Phase 3 | Complete |
| METH-05 | Phase 3 | Complete |
| METH-06 | Phase 3 | Complete |
| METH-07 | Phase 3 | Complete |
| AGNT-01 | Phase 4 | Complete |
| AGNT-02 | Phase 4 | Complete |
| AGNT-03 | Phase 4 | Complete |
| AGNT-04 | Phase 4 | Complete |
| AGNT-05 | Phase 4 | Complete |
| AGNT-06 | Phase 4 | Complete |
| AGNT-07 | Phase 4 | Complete |
| AGNT-08 | Phase 4 | Complete |
| AGNT-09 | Phase 4 | Complete |
| AGNT-10 | Phase 4 | Complete |
| AGNT-11 | Phase 4 | Complete |
| METH-02 | Phase 4 | Complete |
| METH-03 | Phase 4 | Complete |
| METH-04 | Phase 4 | Complete |
| OPS-03 | Phase 4 | Complete |
| DEEP-01 | Phase 5 | Complete |
| DEEP-02 | Phase 5 | Complete |
| DEEP-03 | Phase 5 | Complete |
| DEEP-04 | Phase 5 | Complete |
| DEEP-05 | Phase 5 | Complete |
| HOOK-01 | Phase 5 | Complete |
| HOOK-02 | Phase 5 | Complete |
| HOOK-03 | Phase 5 | Complete |
| HOOK-04 | Phase 5 | Complete |
| OPS-02 | Phase 5 | Complete |
| OPS-04 | Phase 5 | Complete |
| OPS-05 | Phase 5 | Complete |
| OPS-06 | Phase 5 | Complete |
| INTG-01 | Phase 6 | Complete |
| INTG-02 | Phase 6 | Complete |
| INTG-03 | Phase 6 | Complete |
| INTG-04 | Phase 6 | Complete |
| INTG-05 | Phase 6 | Complete |
| INTG-06 | Phase 6 | Complete |
| INTG-07 | Phase 6 | Complete |
| MCP-01 | Phase 6 | Complete |
| MCP-02 | Phase 6 | Complete |
| MCP-03 | Phase 6 | Complete |
| MCP-04 | Phase 6 | Complete |
| MCP-05 | Phase 6 | Complete |
| OPS-01 | Phase 6 | Complete |

**Coverage:**
- v1 requirements: 100 total
- Mapped to phases: 100
- Unmapped: 0

---
*Requirements defined: 2026-03-06*
*Last updated: 2026-03-06 after roadmap creation*
