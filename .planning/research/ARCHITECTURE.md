# Architecture Research

**Domain:** CLI tool for codebase analysis and AI configuration generation
**Researched:** 2026-03-06
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLI Entry Layer                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │  init    │  │  scan    │  │  refresh  │  │  configure      │   │
│  │  command │  │  command │  │  command  │  │  command         │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────────────┘   │
│       │              │             │              │                 │
├───────┴──────────────┴─────────────┴──────────────┴─────────────────┤
│                        Orchestrator Layer                           │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Pipeline Runner (scan -> analyze -> generate -> confirm)    │   │
│  └─────────────────────────┬───────────────────────────────────┘   │
│                            │                                       │
├────────────────────────────┼───────────────────────────────────────┤
│                     Scanner Layer                                  │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  │
│  │  Stack     │  │  Convention│  │  Schema    │  │  Workflow  │  │
│  │  Detector  │  │  Analyzer  │  │  Mapper    │  │  Mapper    │  │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  │
│        │               │               │               │          │
├────────┴───────────────┴───────────────┴───────────────┴──────────┤
│                     Generator Layer                                │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  │
│  │  CLAUDE.md │  │  Skill     │  │  Agent     │  │  Hook      │  │
│  │  Generator │  │  Generator │  │  Generator │  │  Generator │  │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘  │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│                     State & Integration Layer                      │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  │
│  │  Project   │  │  Map       │  │  Jira      │  │  GitHub    │  │
│  │  State     │  │  Store     │  │  Client    │  │  Client    │  │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘  │
└────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| CLI Entry Layer | Parse commands, flags, arguments; route to orchestrator | Command classes using oclif or Commander.js |
| Pipeline Runner | Orchestrate scan-analyze-generate-confirm pipeline; manage step ordering and dependencies | Sequential pipeline with event hooks between stages |
| Stack Detector | Detect languages, frameworks, package managers, runtimes from file markers (package.json, Cargo.toml, go.mod, etc.) | Heuristic-based: check for marker files, parse configs, classify |
| Convention Analyzer | Infer coding conventions from git history (commit messages, branch naming) and code patterns (formatting, naming) | Git log parsing, AST sampling, regex pattern matching |
| Schema Mapper | Extract DB schema from migration files, ORM models, SQL dumps | Parse Prisma/TypeORM/Sequelize models, SQL DDL, migration files |
| Workflow Mapper | Map request flows, event chains, state machines, route definitions | Static analysis of routes, middleware chains, event emitters |
| CLAUDE.md Generator | Produce project-level CLAUDE.md with rules, conventions, constraints | Template engine with data from scanners |
| Skill Generator | Produce workflow skill files (/fix-bug, /add-feature, etc.) | Template engine with stack-specific customization |
| Agent Generator | Produce separate agent configs (TPM, engineer, QA, etc.) | Template engine with role-specific instructions |
| Hook Generator | Produce Claude Code hooks for auto-refresh, file watching | Template engine targeting Claude hook format |
| Project State | Persist scan results, user overrides, generation metadata | JSON/YAML files in .claude/ or .skilltrees/ |
| Map Store | Store and serve project maps (file structure, schema, workflows) | Structured data files that agents can reference |
| Jira Client | Read tickets, update status, add comments, link PRs | Atlassian REST API or MCP server config generation |
| GitHub Client | Create branches, open PRs, respond to reviews | GitHub API via Octokit or gh CLI config generation |

## Recommended Project Structure

```
src/
├── cli/                     # CLI entry point and command definitions
│   ├── commands/            # One file per command (init, scan, refresh, configure)
│   ├── prompts/             # Interactive prompts (Inquirer-style confirm/override flows)
│   └── index.ts             # CLI bootstrap
├── pipeline/                # Orchestration logic
│   ├── runner.ts            # Sequential pipeline executor
│   ├── steps.ts             # Step interface and registry
│   └── hooks.ts             # Inter-step hook system
├── scanners/                # All codebase analysis modules
│   ├── stack/               # Stack/framework detection
│   │   ├── detector.ts      # Main detection orchestrator
│   │   ├── markers.ts       # Marker file definitions (package.json -> Node, etc.)
│   │   └── parsers/         # Per-ecosystem parsers (node, python, rust, go, java, etc.)
│   ├── conventions/         # Convention inference
│   │   ├── git.ts           # Git history analysis (commits, branches)
│   │   ├── formatting.ts    # Code style detection (indentation, quotes, etc.)
│   │   └── naming.ts        # File/function naming convention detection
│   ├── schema/              # Database schema extraction
│   │   ├── mapper.ts        # Schema mapping orchestrator
│   │   └── parsers/         # ORM-specific parsers (prisma, typeorm, sequelize, etc.)
│   ├── workflows/           # Application workflow mapping
│   │   ├── routes.ts        # Route/endpoint discovery
│   │   ├── events.ts        # Event emitter/handler mapping
│   │   └── state-machines.ts # State machine detection
│   └── structure/           # File structure with semantic annotations
│       ├── tree.ts          # Directory tree builder
│       └── annotator.ts     # Semantic annotation engine
├── generators/              # All output generation modules
│   ├── claude-md.ts         # CLAUDE.md generator
│   ├── skills/              # Skill file generators
│   │   ├── fix-bug.ts       # /fix-bug skill template
│   │   ├── add-feature.ts   # /add-feature skill template
│   │   ├── create-pr.ts     # /create-pr skill template
│   │   └── index.ts         # Skill generator registry
│   ├── agents/              # Agent config generators
│   │   ├── engineer.ts      # Principal engineer agent
│   │   ├── tpm.ts           # TPM agent
│   │   ├── qa.ts            # QA/tester agent
│   │   ├── security.ts      # Security analyst agent
│   │   └── index.ts         # Agent generator registry
│   ├── hooks/               # Hook generators
│   │   ├── auto-refresh.ts  # Map auto-refresh hooks
│   │   └── coderabbit.ts    # CodeRabbit monitoring hooks
│   └── permissions.ts       # Permission config generator
├── integrations/            # External service clients
│   ├── jira/                # Jira/Atlassian integration
│   ├── github/              # GitHub integration
│   └── coderabbit/          # CodeRabbit integration
├── state/                   # State management
│   ├── store.ts             # Project state read/write
│   ├── maps.ts              # Map storage and retrieval
│   └── cache.ts             # Scan result caching
├── templates/               # Template files for generation
│   ├── claude-md/           # CLAUDE.md template fragments
│   ├── skills/              # Skill file templates
│   ├── agents/              # Agent config templates
│   └── hooks/               # Hook templates
└── shared/                  # Shared utilities
    ├── types.ts             # Core type definitions
    ├── fs.ts                # File system utilities
    ├── git.ts               # Git interaction utilities
    └── logger.ts            # Logging
```

### Structure Rationale

- **cli/:** Thin layer -- commands delegate immediately to the pipeline. This keeps CLI framework coupling minimal; swapping from Commander to oclif would only touch this folder.
- **pipeline/:** Central orchestration separated from both input (CLI) and processing (scanners/generators). This is the "brain" that sequences everything.
- **scanners/:** Each scanner is independent and produces a typed result object. They do not know about generators. This enables running scanners in parallel and adding new scanners without touching existing ones.
- **generators/:** Each generator consumes scanner output and produces file content. Generators are pure functions: input data in, file content out. No side effects until the pipeline writes files.
- **templates/:** Separating templates from generator logic allows non-developers to customize output without touching TypeScript. Templates use a simple interpolation engine (Handlebars or tagged template literals).
- **integrations/:** Isolated from the core tool. These are optional -- the tool works without Jira or GitHub configured. Integration clients implement a common interface so adding new services is straightforward.
- **state/:** Single responsibility for persistence. All reads/writes go through this module, making it easy to change storage format or location.

## Architectural Patterns

### Pattern 1: Pipeline Architecture (Primary)

**What:** The entire init flow is a sequential pipeline of discrete steps: detect -> scan -> analyze -> generate -> confirm -> write. Each step receives the accumulated context from prior steps and adds its own results.

**When to use:** Always -- this is the backbone. Every command (init, scan, refresh) runs a pipeline with different step configurations.

**Trade-offs:** Simple to understand and debug (each step is isolated). Slightly less flexible than a DAG, but the dependencies are linear enough that a pipeline works. If parallel scanning is needed, the scan step internally parallelizes its sub-scanners.

**Example:**
```typescript
interface PipelineStep<TContext> {
  name: string;
  execute(context: TContext): Promise<TContext>;
  rollback?(context: TContext): Promise<void>;
}

interface ScanContext {
  repoRoot: string;
  stack?: StackResult;
  conventions?: ConventionResult;
  schema?: SchemaResult;
  workflows?: WorkflowResult;
  structure?: StructureResult;
  generated?: GeneratedFiles;
  userOverrides?: UserOverrides;
}

class PipelineRunner {
  private steps: PipelineStep<ScanContext>[] = [];

  addStep(step: PipelineStep<ScanContext>) {
    this.steps.push(step);
  }

  async run(initial: ScanContext): Promise<ScanContext> {
    let context = initial;
    for (const step of this.steps) {
      context = await step.execute(context);
    }
    return context;
  }
}
```

### Pattern 2: Scanner Plugin Registry

**What:** Scanners register themselves with a registry keyed by what they detect. The pipeline asks the registry "give me all scanners for this repo" and the registry returns applicable ones based on marker files found. New scanners are added by implementing an interface and registering.

**When to use:** For the scanner layer specifically. Enables stack-agnostic scanning -- the tool does not hardcode which languages/frameworks it supports.

**Trade-offs:** More indirection than direct imports, but essential for extensibility. The registry pattern is proven by ESLint's rule system and oclif's command/plugin system.

**Example:**
```typescript
interface Scanner<TResult> {
  name: string;
  /** Return true if this scanner applies to the given repo */
  appliesTo(repoRoot: string): Promise<boolean>;
  /** Run the scan and return structured results */
  scan(repoRoot: string, context: ScanContext): Promise<TResult>;
}

class ScannerRegistry {
  private scanners: Scanner<unknown>[] = [];

  register(scanner: Scanner<unknown>) {
    this.scanners.push(scanner);
  }

  async getApplicable(repoRoot: string): Promise<Scanner<unknown>[]> {
    const results = await Promise.all(
      this.scanners.map(async (s) => ({
        scanner: s,
        applies: await s.appliesTo(repoRoot),
      }))
    );
    return results.filter((r) => r.applies).map((r) => r.scanner);
  }
}
```

### Pattern 3: Marker-File Heuristic Detection

**What:** Stack detection works by checking for known marker files and parsing their contents. This is how GitHub Linguist, Dependabot, Renovate, and every CI system detects project type. A marker map defines: "if package.json exists and has `next` in dependencies, this is a Next.js project."

**When to use:** For all stack/framework detection. This is the established, battle-tested approach.

**Trade-offs:** Requires maintaining a marker database, but the markers are stable (package.json has existed for 12+ years). New frameworks just need new marker entries, not new detection logic.

**Example:**
```typescript
interface StackMarker {
  /** File that must exist */
  file: string;
  /** Optional: key to check in parsed file */
  check?: (parsed: unknown) => boolean;
  /** What this marker indicates */
  indicates: { language: string; framework?: string; runtime?: string };
}

const MARKERS: StackMarker[] = [
  {
    file: "package.json",
    check: (pkg: any) => "next" in (pkg.dependencies || {}),
    indicates: { language: "TypeScript/JavaScript", framework: "Next.js", runtime: "Node.js" },
  },
  {
    file: "Cargo.toml",
    indicates: { language: "Rust", runtime: "Native" },
  },
  {
    file: "go.mod",
    indicates: { language: "Go", runtime: "Native" },
  },
  // ... extensible
];
```

### Pattern 4: Template-Driven Generation with Data Binding

**What:** Generated files (CLAUDE.md, skills, agents, hooks) are produced by binding scan results into templates. Templates are separate files, not embedded strings. This is how Yeoman, Angular CLI, Create React App, and every scaffolding tool works.

**When to use:** For all file generation. Keeps generation logic clean and templates editable.

**Trade-offs:** Slightly more complex than string concatenation, but dramatically better for maintenance, customization, and testing.

### Pattern 5: Confirm-Before-Write (Human-in-the-Loop)

**What:** After scanning and generating, the tool presents a summary of what it detected and what it will generate. The user confirms or overrides before any files are written. This is the pattern Cline uses for safety and Yeoman uses in its prompting phase.

**When to use:** Always during init. Optional during refresh (can auto-write with --yes flag).

**Trade-offs:** Adds a step, but dramatically reduces user frustration from wrong auto-detection. Critical for trust -- users need to see what the tool thinks before it writes.

## Data Flow

### Init Command Flow

```
User runs: skilltrees init
    |
    v
[CLI Parser] --> extract repo root, flags
    |
    v
[Pipeline Runner] --> constructs and runs pipeline
    |
    v
[Stack Detection Step]
    |  Reads: package.json, Cargo.toml, go.mod, *.csproj, etc.
    |  Produces: StackResult { languages, frameworks, packageManagers, runtimes }
    v
[Convention Analysis Step]
    |  Reads: git log, .editorconfig, .prettierrc, ESLint config, sample files
    |  Produces: ConventionResult { commitFormat, branchNaming, codeStyle, testPatterns }
    v
[Schema Mapping Step]  (if DB detected)
    |  Reads: migration files, ORM models, SQL scripts
    |  Produces: SchemaResult { tables, relationships, indexes }
    v
[Workflow Mapping Step]
    |  Reads: route files, middleware, event handlers, controllers
    |  Produces: WorkflowResult { routes, events, pipelines }
    v
[Structure Annotation Step]
    |  Reads: directory tree, file contents (sampled)
    |  Produces: StructureResult { annotatedTree, purposeMap }
    v
[User Confirmation Step]
    |  Presents: summary of all detected data
    |  Accepts: overrides, corrections, additions
    |  Produces: UserOverrides
    v
[Generation Step]
    |  Consumes: all scan results + overrides
    |  Produces: GeneratedFiles { claudeMd, skills[], agents[], hooks[], permissions }
    v
[Write Step]
    |  Writes: all generated files to .claude/ and project root
    |  Produces: WriteReport { filesCreated, filesModified }
    v
[State Persistence Step]
    |  Writes: scan results + metadata to .skilltrees/state.json
    |  Enables: future refresh commands to diff against
    v
Done. Report to user.
```

### Refresh/Auto-Update Flow

```
Hook fires (file changed) OR user runs: skilltrees refresh
    |
    v
[Load Previous State] from .skilltrees/state.json
    |
    v
[Incremental Scan] -- only scan what changed
    |  Compare file mtimes or git diff since last scan
    |  Re-run only affected scanners
    v
[Diff Against Previous] -- identify what changed in scan results
    |
    v
[Regenerate Affected Files] -- only regenerate configs affected by changes
    |
    v
[Write Updated Files]
    |
    v
[Update State]
```

### Key Data Flows

1. **Scan results as structured data:** Every scanner produces a typed result object. These flow forward through the pipeline and are never mutated -- each step produces a new context with its additions. This makes the pipeline debuggable (snapshot context at any step).

2. **Template data binding:** Generator functions receive scan results and produce file content strings. The generator does not write files -- it returns content. The write step handles all filesystem operations. This separation enables dry-run mode and testing without filesystem access.

3. **State persistence for incremental updates:** The scan results are serialized to disk after a successful run. On subsequent runs, the tool loads previous state, computes a diff of what changed in the repo, and only re-scans/re-generates affected parts. This is critical for the auto-refresh hook use case.

4. **User overrides merge:** When the user corrects auto-detected values during confirmation, overrides are stored separately from scan results. On refresh, overrides are preserved and re-applied on top of new scan results. This prevents the tool from reverting user corrections.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| Small repos (< 100 files) | Full scan completes in seconds. No optimization needed. |
| Medium repos (100-10K files) | Marker-file detection stays fast. Convention analysis should sample git history (last 100 commits, not all). File structure annotation should sample directories, not read every file. |
| Large repos (10K+ files) | Incremental scanning is essential. Use git diff for change detection. Cache parsed ASTs. Parallelize scanner execution. Consider scanning only src/ equivalent, not node_modules/vendor/dist. |
| Monorepos | Detect workspace configuration (npm workspaces, Lerna, Turborepo). Scan each workspace as a sub-project. Generate per-workspace configs with shared root CLAUDE.md. |

### Scaling Priorities

1. **First bottleneck:** File I/O during convention analysis and workflow mapping. These read many files. Mitigation: sample-based analysis (read 20 representative files, not all), parallel file reads, respect .gitignore.
2. **Second bottleneck:** Git history parsing for convention detection. Mitigation: limit to last N commits (100-200 is enough to detect patterns), use git log with format strings rather than parsing full diffs.

## Anti-Patterns

### Anti-Pattern 1: Monolithic Scanner

**What people do:** One giant function that detects everything -- stack, conventions, schema, workflows -- in a single pass.
**Why it's wrong:** Impossible to test individually, cannot run scanners in parallel, adding support for a new framework means modifying a 2000-line function.
**Do this instead:** Separate scanners per concern, each implementing a common interface, each independently testable.

### Anti-Pattern 2: Generating Files Inline During Scanning

**What people do:** As soon as a framework is detected, immediately write the CLAUDE.md fragment for it.
**Why it's wrong:** No opportunity for user confirmation, no dry-run capability, generated content cannot be influenced by data from later scan steps (e.g., convention data affecting skill templates).
**Do this instead:** Complete separation between scanning (data collection) and generation (file production). All scan data is available before any generation begins.

### Anti-Pattern 3: Hardcoded Template Strings in TypeScript

**What people do:** Build generated file content with string concatenation or template literals embedded in generator functions.
**Why it's wrong:** Templates become unmaintainable, impossible for users to customize, mixing logic and presentation, hard to test template output.
**Do this instead:** External template files with a lightweight template engine. Generator functions prepare data; templates handle formatting.

### Anti-Pattern 4: Full AST Parsing for Stack Detection

**What people do:** Parse every source file into an AST to determine what frameworks are used.
**Why it's wrong:** Extremely slow, fragile (parser errors on unusual syntax), and unnecessary. Dependency manifests (package.json, Cargo.toml) already declare what frameworks are used.
**Do this instead:** Marker-file heuristics for stack detection. Reserve AST parsing for deep analysis tasks (workflow mapping, purity boundary detection) where manifest data is insufficient.

### Anti-Pattern 5: No State Persistence

**What people do:** Re-scan the entire repo from scratch every time.
**Why it's wrong:** Slow on large repos, cannot preserve user overrides, cannot provide incremental updates, hooks that trigger refresh become expensive.
**Do this instead:** Persist scan results and user overrides. Compute diffs on refresh. Only re-scan what changed.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Jira/Atlassian | Generate MCP server config for Claude Code's Atlassian MCP | Do not build a Jira client -- configure Claude Code to use its existing Atlassian MCP server. Generate .claude/mcp.json entries. |
| GitHub | Generate skill files that use gh CLI and git commands | Claude Code already has terminal access. Skills instruct Claude how to use gh, not wrap the API ourselves. |
| CodeRabbit | Generate hooks that poll PR for CR comments | Hook-based: after PR creation, periodically check for CR feedback and trigger response agent. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| CLI <-> Pipeline | Direct function call | CLI constructs pipeline config, calls runner.run() |
| Pipeline <-> Scanners | Interface-based: Scanner.scan(context) | Scanners are stateless, receive context, return results |
| Pipeline <-> Generators | Interface-based: Generator.generate(scanResults) | Generators receive all scan data, return file content |
| Pipeline <-> User | Prompts via Inquirer.js | Confirmation step pauses pipeline, presents data, collects overrides |
| Pipeline <-> State | State store read/write | State module handles all persistence; pipeline never touches filesystem directly for state |
| Generators <-> Templates | Template engine (Handlebars/EJS/tagged templates) | Templates are passive data; generators prepare binding context |

## Build Order (Dependencies Between Components)

This ordering reflects what must exist before the next layer can be built:

```
Phase 1: Foundation
  shared/types.ts       -- Core type definitions used everywhere
  shared/fs.ts          -- File system utilities
  shared/git.ts         -- Git utilities
  state/store.ts        -- State persistence
  cli/index.ts          -- Minimal CLI bootstrap (even if only "init" exists)

Phase 2: Detection
  scanners/stack/       -- Stack detection (most independent, most testable)
  scanners/structure/   -- File structure mapping
  scanners/conventions/ -- Convention analysis (depends on git utilities)

Phase 3: Deep Analysis
  scanners/schema/      -- Schema mapping (depends on stack detection to know which ORM)
  scanners/workflows/   -- Workflow mapping (depends on stack detection for framework-specific parsing)

Phase 4: Generation
  templates/            -- Template files
  generators/claude-md  -- CLAUDE.md generation (consumes all scanner outputs)
  generators/skills/    -- Skill file generation
  generators/agents/    -- Agent config generation
  generators/hooks/     -- Hook generation
  generators/permissions -- Permission config

Phase 5: Orchestration
  pipeline/             -- Pipeline runner connecting scanners to generators
  cli/commands/init     -- Full init command
  cli/prompts/          -- User confirmation flow

Phase 6: Advanced Features
  state/maps.ts         -- Map auto-refresh system
  integrations/         -- Jira, GitHub, CodeRabbit configs
  cli/commands/refresh  -- Incremental refresh command
  Plugin system          -- Extension points for custom scanners/generators
```

**Rationale:** Types and utilities must exist first. Scanners are independent of generators and can be built/tested in isolation. Generators depend on scanner output types. The pipeline ties everything together and is the last "core" piece. Integrations and advanced features layer on top without affecting the core.

## Sources

- [ESLint Architecture](https://eslint.org/docs/latest/contribute/architecture/) - Plugin/rule registry pattern, visitor pattern for AST traversal
- [oclif CLI Framework](https://oclif.io/docs/introduction/) - Command pattern, plugin system, hook lifecycle for CLI tools
- [Cline Architecture (DeepWiki)](https://deepwiki.com/cline/cline) - Task orchestration, host abstraction, tool dispatch patterns
- [GitHub Linguist](https://github.com/github-linguist/linguist) - Marker-file heuristic detection, language classification approach
- [Yeoman Generator](https://yeoman.io/learning/) - Priority-based pipeline (initializing -> prompting -> writing), scaffolding patterns
- [Plugin Architecture in Node.js](https://www.n-school.com/plugin-based-architecture-in-node-js/) - Plugin manager, interface contracts, lifecycle management
- [Cursor Codebase Indexing](https://docs.cursor.com/context/codebase-indexing) - Merkle tree for change detection, code chunking strategies
- [Cline on Indexing](https://cline.bot/blog/why-cline-doesnt-index-your-codebase-and-why-thats-a-good-thing) - File-by-file traversal vs embedding-based indexing tradeoffs

---
*Architecture research for: CLI codebase analysis and AI configuration generation*
*Researched: 2026-03-06*
