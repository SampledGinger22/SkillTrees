# Feature Research

**Domain:** AI-powered code assistant configuration/onboarding CLI tools
**Researched:** 2026-03-06
**Confidence:** MEDIUM-HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Auto-detect language/framework/stack | Every comparable tool (Rulefy, ai-doc-gen, Aider) does this. Users will not manually specify their stack. | MEDIUM | Parse package.json, Gemfile, pom.xml, go.mod, Cargo.toml, requirements.txt, etc. Aider uses ctags for repo mapping; Rulefy uses repomix for context packaging. |
| Generate CLAUDE.md from scan results | This is the minimum viable output -- a project-aware instruction file. ai-doc-gen already generates CLAUDE.md, AGENTS.md, and .cursor/rules/ from a scan. | MEDIUM | Must include: project overview, build/test commands, code conventions, directory structure, key constraints. |
| Single-command initialization | Trail of Bits claude-code-config uses `/trailofbits:config`. Rulefy uses `npx rulefy`. Users expect zero-friction entry. | LOW | `npx claude-a-repo init` or similar. Must work without global install. |
| Detect and document project structure | Aider maps entire repo with ctags. Repomix packs repos into AI-friendly files. File structure with semantic annotations is baseline. | MEDIUM | Not just directory listing -- annotate what each area does (routes, models, services, utils, tests). |
| Detect build/test/lint commands | Any onboarding tool must find how to build, test, and lint. Users expect this to "just work" from package.json scripts, Makefile targets, CI config, etc. | LOW | Parse scripts from package managers, Makefiles, CI configs (.github/workflows, Jenkinsfile). |
| Detect code conventions from existing code | Rulefy extracts conventions and patterns from codebases. Aider supports CONVENTIONS.md. Users expect the tool to infer style, not ask about it. | MEDIUM | Analyze existing code for patterns: naming (camelCase vs snake_case), import style, error handling patterns, file organization. |
| Detect git conventions from history | Commit message format (conventional commits, etc.) and branch naming patterns are inferable from git log. Users expect this detected, not configured. | MEDIUM | Analyze recent commits for patterns: conventional commits, ticket prefixes, scope usage. Analyze branch names for patterns: feature/*, fix/*, etc. Present findings for user confirmation/override. |
| Generate skill files (slash commands) | Claude Code's skill system is the primary extension point. Trail of Bits ships skills for security. awesome-claude-code-toolkit has 35+ skills. Users expect workflow skills out of the box. | MEDIUM | Core skills: /fix-bug, /add-feature, /create-pr, /review-pr. Each skill defines the process steps, not just a prompt. |
| Safe default permissions | Trail of Bits claude-code-config sets explicit deny rules and blocks `rm -rf`, prevents pushes to main. Users expect secure defaults. | LOW | Generate .claude/settings.json with conservative permissions. Never auto-allow destructive operations. |
| Dry-run / preview mode | Users want to see what will be generated before it overwrites anything. Standard practice in scaffolding tools (yeoman, create-react-app). | LOW | Show file list + diffs before writing. Allow `--dry-run` flag. |
| Idempotent re-runs | Users will run the tool multiple times as their project evolves. Must not clobber manual edits. | MEDIUM | Detect existing configs, merge intelligently, or prompt user. Trail of Bits config "detects what you already have." |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Multi-agent generation (separate agent configs per role) | No existing tool generates a full agent team (engineer, tester, QA, security, TPM, support). ai-doc-gen generates AGENTS.md but as a single doc, not separate invocable agent configs. awesome-claude-code-toolkit has 135 agents but they are generic, not project-specific. | HIGH | Each agent config is tailored to the scanned project -- the security agent knows the actual dependencies, the tester knows the test framework, the TPM knows the Jira project. This is the core differentiator. |
| Database schema mapping | No competing tool maps database schemas for AI context. DbSchema and SchemaCrawler exist as standalone tools, but none integrate schema maps into AI assistant configuration. | HIGH | Auto-detect ORM models (Prisma, SQLAlchemy, ActiveRecord, Entity Framework), or connect to running DB. Generate relationship maps as AI-consumable context. |
| Application workflow mapping | No competitor maps request flows, data pipelines, or state machines for AI context. ai-doc-gen has "request flow analysis" but outputs documentation, not actionable AI context. | HIGH | Trace routes to handlers to services to DB calls. Map event chains. Generate as structured context Claude can use when implementing features. |
| Auto-refresh maps via hooks | Trail of Bits has hooks but for safety guardrails, not for keeping project knowledge current. Auto-refreshing maps means the AI context never goes stale. | MEDIUM | Claude Code hooks fire on file changes. Use PostToolUse hooks to detect when project structure changes and regenerate relevant maps. |
| Jira/Atlassian integration setup | No competing tool configures Jira integration. MCP servers for Atlassian exist but require manual setup. Auto-configuring the connection saves significant onboarding friction. | MEDIUM | Detect Jira project from git remote, .jira config, or environment variables. Configure MCP server connection. Generate skills that reference Jira ticket workflows. |
| GitHub integration setup | Trail of Bits mentions GitHub MCP but doesn't auto-configure it for the specific project. Auto-detecting the GitHub remote and configuring PR/issue workflows is a significant convenience. | LOW-MEDIUM | Detect GitHub remote URL. Configure MCP server. Generate skills for PR creation, review response, branch management. |
| CodeRabbit monitoring agent | No existing tool integrates with CodeRabbit. This is a unique workflow automation -- watching for CR comments and auto-addressing feedback. | HIGH | Requires hooks + polling mechanism. Must detect CR installation on the repo. Background agent pattern is novel for Claude Code. |
| Spec crystallization skill (VSDD) | No competing tool enforces spec-before-implementation methodology. This brings formal verification thinking to everyday development. | MEDIUM | Generate a /spec skill that writes behavioral specs (inputs, outputs, edge cases, failure modes) before any implementation begins. Adversarial review agent validates specs. |
| Adversarial review agent | No competitor generates a dedicated "find the flaw" reviewer separate from the implementation agent. Multi-agent adversarial patterns are rare in this space. | MEDIUM | Separate agent config with explicit instructions to find problems, not confirm correctness. Different from the engineer agent -- its job is to break things. |
| Wave-based parallel execution | GSD-inspired pattern. No competing tool orchestrates agent tasks in parallel based on dependency graphs. | HIGH | Requires dependency graph analysis, parallel task scheduling, result aggregation. Complex orchestration layer. |
| Decision journal / ADR generation | ai-doc-gen generates documentation but not architectural decision records. Auto-detecting past decisions from code comments, READMEs, and commit messages is novel. | MEDIUM | Seed ADR directory from detected patterns. Generate template for future decisions. Integrate into implementation workflows. |
| Model profile system | No competitor configures different model tiers for different tasks. Quality/balanced/budget profiles save API costs without sacrificing quality where it matters. | LOW-MEDIUM | Configure which agent roles use which model tier. Security and architecture reviews use quality tier; routine tasks use budget tier. |
| Dependency impact analysis | Before making changes, map all affected callers and downstream effects. No competing tool pre-computes this for AI context. | HIGH | Static analysis of imports, call graphs, type dependencies. Generate impact maps that agents consult before modifying code. |
| Session pause/resume with handoff | Context engineering for persistence across Claude sessions. No competitor generates structured handoff files. | MEDIUM | Generate state files, handoff documents, and session context that allow resuming work across sessions without losing context. |
| Interactive confirmation flow | Present detected conventions and ask user to confirm/override before generating. Not "wizard" mode, but "here's what I found, is this right?" | LOW | Detect conventions, present summary, allow overrides. Faster than a wizard, more accurate than pure auto-detection. |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Web UI / dashboard | "I want to see all my agents and skills visually" | Massively increases scope. CLI tool users prefer CLI. Trail of Bits and all competitors are CLI-only or editor-integrated. Maintaining a UI doubles the codebase. | Generate well-organized markdown files that render nicely in any editor/GitHub. Use `--list` commands for CLI visibility. |
| CI/CD pipeline generation | "If you know my stack, generate my GitHub Actions too" | Out of scope -- this is a Claude Code configuration tool, not a DevOps scaffolder. CI/CD generation is a different problem domain with many existing solutions. | Detect existing CI/CD configuration and teach Claude about it. Don't generate CI, help Claude understand it. |
| Multi-repo orchestration | "I have a monorepo with 5 services" | Exponentially increases complexity. Each repo is a separate context. Cross-repo dependencies are a different problem. | Run the tool once per repo. Generate context that references related repos by name but don't try to orchestrate across them. |
| Runtime monitoring / APM | "Track Claude's performance in production" | This is a dev-time configuration tool, not an observability platform. Conflating the two creates a confused product. | Generate configs that work well. Let ccusage handle cost tracking. Let Claude's built-in metrics handle performance. |
| Code generation from scratch | "Generate a whole new project with Claude" | The tool onboards Claude onto existing projects. Greenfield generation is create-react-app, not this tool. Trying to do both dilutes the value proposition. | Focus on existing repos. If a user wants greenfield, they should use standard scaffolding tools first, then run this tool. |
| Automatic skill updates from cloud | "Keep my skills updated automatically" | Creates dependency on external service. Breaks offline usage. Trust/security concerns with auto-updating executable configs. | Version skills with the project in .claude/. User explicitly re-runs the tool to update. |
| Real-time convention enforcement | "Block commits that violate detected conventions" | The tool detects conventions; enforcement is linting's job (ESLint, Prettier, RuboCop). Adding enforcement duplicates existing tooling and creates conflicts. | Detect existing linters, document their rules in CLAUDE.md so Claude follows them. Don't re-implement linting. |
| LLM-agnostic output | "Generate configs for Cursor, Copilot, and Claude Code" | Spreading across multiple AI assistants means doing none well. Each has different extension models. ai-doc-gen tries this and produces shallow output for each. | Claude Code is the target. Generate CLAUDE.md, .claude/ skills, agents, hooks. Other tools (Rulefy) handle Cursor. |

## Feature Dependencies

```
[Stack Detection]
    |--requires--> [File Structure Scan]
    |--requires--> [Package Manager Detection]
    |--enables---> [CLAUDE.md Generation]
    |--enables---> [Convention Detection]
    |--enables---> [Skill Generation]
    |--enables---> [Agent Generation]

[Convention Detection]
    |--requires--> [Stack Detection]
    |--requires--> [Git History Analysis]
    |--enables---> [CLAUDE.md Generation]

[CLAUDE.md Generation]
    |--requires--> [Stack Detection]
    |--requires--> [Convention Detection]
    |--requires--> [File Structure Scan]

[Skill Generation]
    |--requires--> [Stack Detection]
    |--requires--> [Convention Detection]
    |--enhances--> [CLAUDE.md Generation]

[Agent Generation]
    |--requires--> [Skill Generation]
    |--requires--> [Stack Detection]

[Database Schema Mapping]
    |--requires--> [Stack Detection] (to find ORM)
    |--enhances--> [Agent Generation] (agents get DB context)
    |--enhances--> [CLAUDE.md Generation]

[Workflow Mapping]
    |--requires--> [Stack Detection]
    |--requires--> [File Structure Scan]
    |--enhances--> [Agent Generation]

[Auto-refresh Hooks]
    |--requires--> [File Structure Scan]
    |--requires--> [Skill Generation] (hooks reference skills)
    |--enhances--> [Database Schema Mapping]
    |--enhances--> [Workflow Mapping]

[Jira Integration]
    |--requires--> [Skill Generation]
    |--enhances--> [Agent Generation] (TPM agent needs Jira)

[GitHub Integration]
    |--requires--> [Skill Generation]
    |--enhances--> [Agent Generation] (PR agent needs GitHub)

[CodeRabbit Monitoring]
    |--requires--> [GitHub Integration]
    |--requires--> [Auto-refresh Hooks]

[Spec Crystallization]
    |--requires--> [Skill Generation]
    |--enhances--> [Agent Generation]

[Adversarial Review]
    |--requires--> [Agent Generation]
    |--enhances--> [Spec Crystallization]

[Wave-based Parallelism]
    |--requires--> [Agent Generation]
    |--requires--> [Dependency Impact Analysis]

[Model Profiles]
    |--requires--> [Agent Generation]
    |--independent-of--> most other features

[Session Pause/Resume]
    |--requires--> [CLAUDE.md Generation] (context structure)
    |--independent-of--> most other features
```

### Dependency Notes

- **Agent Generation requires Skill Generation:** Agents invoke skills; skills must exist first.
- **CodeRabbit Monitoring requires GitHub Integration:** Must know the repo's GitHub context to poll for CR comments.
- **Wave-based Parallelism requires Dependency Impact Analysis:** Can't parallelize safely without knowing what depends on what.
- **All generation requires Stack Detection:** The scanner output feeds every generator. This is the foundation.
- **Database Schema Mapping enhances but doesn't block Agent Generation:** Agents can work without DB context; they work better with it.

## MVP Definition

### Launch With (v1)

Minimum viable product -- enough to demonstrate the core value proposition.

- [ ] **Stack/framework auto-detection** -- Foundation for everything else
- [ ] **File structure scan with semantic annotations** -- Map what each directory/area does
- [ ] **Git convention detection** -- Commit message format, branch naming patterns
- [ ] **Code convention detection** -- Naming, imports, error handling patterns
- [ ] **CLAUDE.md generation** -- The primary output file with project-specific rules
- [ ] **Core skill generation** -- /fix-bug, /add-feature, /create-pr, /review-pr
- [ ] **Safe permission defaults** -- .claude/settings.json with conservative deny rules
- [ ] **Interactive confirmation** -- "Here's what I found, confirm or override"
- [ ] **Dry-run mode** -- Preview output before writing
- [ ] **Idempotent re-runs** -- Detect existing configs, don't clobber

### Add After Validation (v1.x)

Features to add once core scanning and generation is proven.

- [ ] **Agent generation (engineer, tester, QA, security)** -- Add once skill system is stable
- [ ] **Database schema mapping** -- Add when ORM detection is reliable
- [ ] **GitHub integration setup** -- Add when MCP server configuration is proven
- [ ] **Jira integration setup** -- Add when MCP server configuration is proven
- [ ] **Workflow mapping** -- Add when file structure scan is comprehensive
- [ ] **Auto-refresh hooks** -- Add once maps exist to refresh
- [ ] **Model profile system** -- Add once multiple agents exist to profile
- [ ] **Best practices document generation** -- Add once stack detection is mature

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] **CodeRabbit monitoring agent** -- Complex background agent pattern, defer until core is solid
- [ ] **Wave-based parallel execution** -- Requires mature agent system and dependency analysis
- [ ] **Spec crystallization / VSDD methodology** -- Advanced workflow, defer until agents are battle-tested
- [ ] **Adversarial review agent** -- Requires stable multi-agent orchestration
- [ ] **Dependency impact analysis** -- Requires deep static analysis, high complexity
- [ ] **Session pause/resume** -- Nice to have, not core value proposition
- [ ] **Decision journal / ADR generation** -- Additive feature, not critical path
- [ ] **Rollback playbooks** -- Advanced safety feature, defer
- [ ] **Mutation testing awareness** -- Niche feature, low priority for launch
- [ ] **Purity boundary mapping** -- Academic concept, validate demand first

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Stack/framework auto-detection | HIGH | MEDIUM | P1 |
| File structure scan | HIGH | MEDIUM | P1 |
| CLAUDE.md generation | HIGH | MEDIUM | P1 |
| Git convention detection | HIGH | LOW | P1 |
| Code convention detection | MEDIUM | MEDIUM | P1 |
| Core skill generation | HIGH | MEDIUM | P1 |
| Safe permission defaults | HIGH | LOW | P1 |
| Interactive confirmation | MEDIUM | LOW | P1 |
| Dry-run mode | MEDIUM | LOW | P1 |
| Idempotent re-runs | MEDIUM | MEDIUM | P1 |
| Agent generation (multi-role) | HIGH | HIGH | P2 |
| Database schema mapping | MEDIUM | HIGH | P2 |
| GitHub integration setup | HIGH | MEDIUM | P2 |
| Jira integration setup | MEDIUM | MEDIUM | P2 |
| Workflow mapping | MEDIUM | HIGH | P2 |
| Auto-refresh hooks | MEDIUM | MEDIUM | P2 |
| Model profile system | MEDIUM | LOW | P2 |
| Best practices generation | LOW | LOW | P2 |
| CodeRabbit monitoring | MEDIUM | HIGH | P3 |
| Wave-based parallelism | MEDIUM | HIGH | P3 |
| Spec crystallization (VSDD) | MEDIUM | MEDIUM | P3 |
| Adversarial review agent | MEDIUM | MEDIUM | P3 |
| Dependency impact analysis | MEDIUM | HIGH | P3 |
| Session pause/resume | LOW | MEDIUM | P3 |
| Decision journal / ADRs | LOW | MEDIUM | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | Rulefy | ai-doc-gen | Trail of Bits config | awesome-claude-code-toolkit | Claude-A-Repo (Ours) |
|---------|--------|------------|---------------------|---------------------------|---------------------|
| Auto-detect stack | Partial (via repomix) | Yes (multi-agent) | No (manual) | No (generic) | Yes (deep scan) |
| Generate AI config files | .cursor/rules only | CLAUDE.md + AGENTS.md + .cursor/rules | CLAUDE.md + settings.json | 135 generic agents | CLAUDE.md + skills + agents + hooks (all project-specific) |
| Project-specific output | Yes (conventions) | Yes (documentation) | No (opinionated defaults) | No (generic templates) | Yes (everything tailored) |
| Multi-agent configs | No | Single AGENTS.md | No | 135 generic agents | Separate agent configs per role, project-aware |
| Skill generation | No | No | Ships skills (security) | 35 curated skills | Project-specific skills |
| Hook generation | No | No | Safety hooks only | 19 hook scripts | Auto-refresh + safety hooks |
| Database mapping | No | No | No | No | Schema + relationship maps |
| Workflow mapping | No | Request flow analysis | No | No | Full workflow + data pipeline maps |
| Integration setup (Jira/GitHub) | No | GitLab only | Mentions GitHub MCP | No | Jira + GitHub auto-config |
| Convention detection | Yes (via LLM) | No | No (prescribes conventions) | No | Yes (git history + code analysis) |
| Permission management | No | No | Yes (deny rules) | No | Yes (safe defaults) |
| Interactive confirmation | No | No | Yes (detects existing) | No | Yes (confirm/override) |
| Handles large repos | Yes (compression) | Yes (concurrent) | N/A | N/A | Yes (incremental scan) |

**Key competitive gaps we fill:**
1. No tool generates project-specific multi-agent teams
2. No tool maps database schemas for AI context
3. No tool maps application workflows for AI context
4. No tool auto-configures Jira integration
5. No tool generates auto-refresh hooks to keep context current

## Sources

- [Trail of Bits claude-code-config](https://github.com/trailofbits/claude-code-config) -- Opinionated Claude Code defaults
- [Rulefy](https://github.com/niklub/rulefy) -- Cursor rules generator from codebase analysis
- [ai-doc-gen](https://github.com/divar-ir/ai-doc-gen) -- Multi-agent codebase documentation generator
- [awesome-claude-code-toolkit](https://github.com/rohitg00/awesome-claude-code-toolkit) -- 135 agents, 35 skills, 19 hooks
- [awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) -- Curated Claude Code resources
- [Aider conventions documentation](https://aider.chat/docs/usage/conventions.html) -- Convention file support
- [Cursor Rules documentation](https://docs.cursor.com/context/rules) -- Cursor's rule system
- [Claude Code setup docs](https://code.claude.com/docs/en/setup) -- Official Claude Code configuration
- [SkillHub marketplace](https://www.skillhub.club/) -- Claude Code skills marketplace

---
*Feature research for: AI-powered code assistant configuration/onboarding CLI tools*
*Researched: 2026-03-06*
