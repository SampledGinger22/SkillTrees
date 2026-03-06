# Phase 1: CLI Foundation & Stack Detection - Research

**Researched:** 2026-03-06
**Domain:** Claude Code plugin with repo scanning, stack/convention detection, and interactive confirmation
**Confidence:** HIGH

## Summary

Phase 1 builds the SkillTrees scanning engine as a Claude Code plugin distributed via npm. The engine auto-detects a repository's stack, conventions, structure, and dependencies, then presents results through a category-by-category interactive confirmation walkthrough. The tool is invoked exclusively as a Claude Code skill (`/st:init-project`) -- there is no standalone CLI mode.

The architecture is a pipeline (detect -> scan -> analyze -> confirm) with pluggable scanners implementing a common interface. Each scanner produces typed results with confidence levels. The confirmation flow uses `@clack/prompts` for a category-by-category walkthrough with field-level editing. All stack choices are locked: TypeScript 5.8+, Node.js 22 LTS, Commander.js 14.x (for internal CLI infrastructure only -- not user-facing), @clack/prompts 1.1.x, fast-glob 3.x, simple-git 3.32.x, Zod 4.x, picocolors 1.x, js-yaml 4.x, smol-toml 1.x, tsup 8.5.x, Vitest 4.x.

**Critical finding:** Claude Code now has a full plugin system with npm distribution. The project should use the plugin format (`.claude-plugin/plugin.json` manifest + `skills/` directory) rather than raw postinstall symlink hacks. Plugins distributed via npm are a first-class supported source type. This is cleaner, more maintainable, and future-proof compared to the postinstall auto-registration approach originally discussed.

**Primary recommendation:** Structure the npm package as a Claude Code plugin with `.claude-plugin/plugin.json` manifest, `skills/` directory containing `/st:init-project` and other skill definitions, and optional hooks. Use npm as the distribution source for a marketplace entry. The plugin's skills invoke TypeScript scanning logic bundled in the package.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Package name:** `skilltrees`, Claude Code skill only (no standalone CLI), `/st:` prefix namespace
- **Entry point:** `/st:init-project` skill command
- **Installation:** `npm install -g skilltrees` with postinstall auto-registration into `~/.claude/`
- **Confirmation flow:** Category-by-category walkthrough with mandatory confirmation (no skip option)
- **Field-level edit** within each category, confidence levels (HIGH/MEDIUM/LOW)
- **LOW confidence** = ask user directly with best guess as editable default
- **Walkthrough order:** Stack -> Git conventions -> Code conventions -> File structure -> Partial patterns -> Final summary
- **Partial pattern threshold:** 40-70% = flagged, >70% = auto-adopted but still shown for confirmation
- **Adopted patterns:** Generate cleanup checklist + `/st:cleanup` skill
- **Dry-run:** Runs full walkthrough but writes no files
- **Stack:** TypeScript 5.8+, Node.js 22 LTS, Commander.js 14.x, @clack/prompts 1.1.x, fast-glob 3.x, simple-git 3.32.x, Zod 4.x, picocolors 1.x, js-yaml 4.x, smol-toml 1.x
- **Build:** tsup 8.5.x, Vitest 4.x, tsx for dev

### Claude's Discretion
- Internal project structure (directory layout, module boundaries)
- Scanner implementation details (how marker detection works internally)
- State persistence format (JSON vs YAML for internal state)
- Error handling patterns and graceful degradation strategy

### Deferred Ideas (OUT OF SCOPE)
- Configurable skill prefix (let users choose their own instead of `/st:`)
- Configurable partial pattern threshold via CLI flag
- Non-interactive dry-run mode for CI/scripting

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| SCAN-01 | Auto-detect language, framework, tech stack from marker files | Marker-file heuristic detection pattern; stack marker database design |
| SCAN-02 | Map file/directory structure with semantic annotations | fast-glob for discovery; annotator module with purpose classification |
| SCAN-03 | Detect commit message conventions from git history | simple-git `.log()` with format options; pattern matching on messages |
| SCAN-04 | Detect branch naming conventions from git history | simple-git `.branch()` for listing; regex classification |
| SCAN-05 | Detect code conventions from existing code | File sampling strategy; regex-based pattern detection for naming, imports, error handling |
| SCAN-06 | Detect build/test/lint commands | Parse package.json scripts, Makefile targets, CI config files |
| SCAN-07 | Detect ORM/database models and map schema | Marker-based ORM detection (Prisma schema, TypeORM entities, etc.) |
| SCAN-08 | Trace application workflows (routes, events, state machines) | Framework-specific route/handler pattern detection |
| SCAN-09 | Map function/module dependency graph | Import/require statement parsing; call graph extraction |
| SCAN-10 | Identify pure vs effectful code boundaries | Heuristic classification of modules by I/O, side effects |
| SCAN-11 | Present all detected conventions for user confirmation/override | @clack/prompts group/select/text for category-by-category walkthrough |
| SCAN-12 | Filter bot commits and weigh recent history | Bot author list; recency weighting algorithm for git analysis |
| SCAN-13 | Detect UI patterns and recurring code patterns | File sampling; structural pattern matching across files |
| SCAN-14 | Identify partially-implemented patterns (e.g., 60% adoption) | Per-pattern adoption percentage calculation |
| SCAN-15 | Ask user if partial pattern is intentional, adopt as standard | @clack/prompts confirm/select in partial patterns walkthrough step |
| SCAN-16 | Create cleanup tasks for non-adherent code if pattern adopted | Cleanup checklist generator; `/st:cleanup` skill scaffolding |
| SCAN-17 | Graceful degradation when scanner fails | Try-catch per scanner; warning collection; partial results |
| SCAN-18 | Apply project-type presets after detection | Preset registry (API, UI app, CLI, data pipeline); post-detection adjustment |
| SCAN-19 | Test gap analysis | Test file discovery vs source file mapping; coverage heuristic |
| SCAN-20 | Detect deprecated deps, pending migrations, version mismatches | Dependency version checking; migration file detection |
| UX-01 | Install globally as Claude Code skill | Claude Code plugin format with npm distribution |
| UX-02 | Invoke skill from within any repo to init | `/st:init-project` skill with `$ARGUMENTS` for repo path |
| UX-03 | Dry-run/preview mode | `--dry-run` flag; full walkthrough, no file writes |
| UX-06 | Add custom skills/agents during init | Extensibility hooks in the confirmation flow |
| UX-07 | Global install via npm that registers in ~/.claude/ | npm package with `.claude-plugin/plugin.json`; marketplace or `--plugin-dir` |

</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | 5.8+ | Language | Type safety for structured config generation; `--erasableSyntaxOnly` for direct Node execution |
| Node.js | 22 LTS | Runtime | Native ESM, `fs.glob`, stable `node --run`; required by Commander 14.x |
| Commander.js | 14.x | Internal CLI infrastructure | 18ms startup, zero deps; used internally for argument parsing if needed, not user-facing |
| @clack/prompts | 1.1.x | Interactive confirmation UI | Beautiful, minimal prompts; `group()`, `select()`, `multiselect()`, `text()`, `confirm()`, `spinner()` |
| fast-glob | 3.x | File discovery | Fastest glob for Node.js; async traversal; `.gitignore`-aware with `ignore` patterns |
| simple-git | 3.32.x | Git history analysis | `.log()`, `.branch()`, `.diff()` without manual shell-out; TypeScript types bundled |
| Zod | 4.x (zod/mini) | Schema validation | 6.5x faster than v3; 10KB mini variant; validates scan results and generated configs |
| picocolors | 1.x | Terminal colors | 2x faster than chalk; zero deps; 6KB total |
| js-yaml | 4.x | YAML parsing | Parse CI configs, docker-compose, GitHub Actions |
| smol-toml | 1.x | TOML parsing | Spec-compliant TOML 1.0; needed for Cargo.toml, pyproject.toml |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| tsx | latest | Dev-time TypeScript execution | During development only; `tsx watch` for rapid iteration |
| tsup | 8.5.x | Build/bundle | Produce ESM bundle from TypeScript; single CLI entry point |
| Vitest | 4.x | Testing | Unit + integration tests for scanners; native TS/ESM |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Commander 14 | None needed | Commander is internal infrastructure only; the tool is a Claude Code plugin, not a standalone CLI |
| @clack/prompts | Inquirer 12 | Inquirer has more prompt types but is 80% larger; clack covers all needed types |
| fast-glob | Node.js fs.glob | fs.glob is newer and less battle-tested; fast-glob is more reliable across platforms |
| Zod 4 | Zod 3 | No reason for v3; v4 is 6.5x faster with mini variant |

**Installation:**
```bash
# Core
npm install commander @clack/prompts fast-glob simple-git js-yaml smol-toml zod picocolors

# Dev dependencies
npm install -D typescript tsup vitest tsx @types/js-yaml @types/node
```

## Architecture Patterns

### Claude Code Plugin Structure

**Critical pattern:** The npm package must be structured as a Claude Code plugin, not just loose skills.

```
skilltrees/                          # npm package root
  .claude-plugin/
    plugin.json                     # Plugin manifest (name, description, version)
  skills/
    st-init-project/
      SKILL.md                      # /st:init-project skill definition
      scripts/
        run-scan.sh                 # Shell script that invokes the bundled scanner
    st-cleanup/
      SKILL.md                      # /st:cleanup skill definition
  dist/                             # Compiled TypeScript scanner engine
    cli.js                          # Entry point for scanner execution
    ...
  src/                              # Source code (not shipped in npm)
    scanners/
    pipeline/
    prompts/
    state/
    shared/
  package.json
  tsconfig.json
  tsup.config.ts
```

**Plugin manifest** (`.claude-plugin/plugin.json`):
```json
{
  "name": "st",
  "description": "SkillTrees - Auto-detect stack, conventions, and structure from any repo to generate Claude Code configurations",
  "version": "1.0.0",
  "author": {
    "name": "SkillTrees"
  }
}
```

**Key insight:** The plugin `name` becomes the namespace prefix. Setting `"name": "st"` means skills are invoked as `/st:init-project`, `/st:cleanup`, etc. -- exactly matching the locked decision for `/st:` prefix.

### Skill-to-Scanner Bridge

**What:** Skills are markdown instruction files that Claude reads. The actual scanning logic lives in compiled TypeScript. The skill instructs Claude to execute the scanner via a shell command.

**SKILL.md for init-project:**
```yaml
---
name: init-project
description: Scan the current repo and generate Claude Code configurations. Detects stack, conventions, structure, and dependencies.
disable-model-invocation: true
argument-hint: [--dry-run]
---

Initialize this project for Claude Code by scanning the codebase.

Run the scanner:
```bash
node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" scan --cwd . $ARGUMENTS
```

The scanner will:
1. Detect language, framework, and tech stack
2. Analyze git history for conventions
3. Map file structure with semantic annotations
4. Detect code patterns and partial implementations
5. Present results for your confirmation
6. Generate configuration files (unless --dry-run)

Follow the interactive prompts to confirm or edit each detection category.
```

### Recommended Source Structure

```
src/
  cli.ts                    # Entry point: parse args, run pipeline
  pipeline/
    runner.ts               # Sequential pipeline executor
    context.ts              # ScanContext type and builder
  scanners/
    registry.ts             # Scanner registry (register + getApplicable)
    types.ts                # Scanner interface, result types
    stack/
      detector.ts           # Stack detection orchestrator
      markers.ts            # Marker file database
      parsers/              # Per-ecosystem parsers (node, python, rust, go, java, dotnet)
    conventions/
      git.ts                # Git history analysis (commits, branches)
      code.ts               # Code style detection (naming, imports, formatting)
      bot-filter.ts         # Known bot commit authors
    structure/
      tree.ts               # Directory tree with semantic annotations
      annotator.ts          # Purpose classification engine
    patterns/
      detector.ts           # Recurring pattern detection
      partial.ts            # Partial implementation analysis (40-70% threshold)
    schema/
      detector.ts           # ORM/DB schema detection
    workflows/
      detector.ts           # Route/handler/event chain detection
    dependencies/
      analyzer.ts           # Dependency graph, deprecated deps, version checks
    testing/
      gap-analyzer.ts       # Test coverage gap analysis
    presets/
      registry.ts           # Project-type presets (API, UI, CLI, data pipeline)
  prompts/
    walkthrough.ts          # Category-by-category confirmation flow
    categories/
      stack.ts              # Stack confirmation UI
      git-conventions.ts    # Git convention confirmation UI
      code-conventions.ts   # Code convention confirmation UI
      structure.ts          # Structure confirmation UI
      patterns.ts           # Partial pattern confirmation UI
    summary.ts              # Final summary before generation
    shared.ts               # Shared prompt utilities (confidence display, field editor)
  state/
    store.ts                # Persist scan results + user overrides
    types.ts                # State schema definitions
  output/
    writer.ts               # File writer (respects dry-run flag)
    cleanup-tasks.ts        # Cleanup checklist generator
    cleanup-skill.ts        # /st:cleanup skill generator
  shared/
    types.ts                # Core types (ScanResult, Confidence, etc.)
    fs.ts                   # File system utilities (read, exists, glob wrappers)
    git.ts                  # Git utilities (wrapping simple-git)
    logger.ts               # Structured logging with picocolors
    errors.ts               # Error types and graceful degradation
```

### Pattern 1: Scanner Plugin Registry

**What:** Scanners register with a registry and self-report applicability. The pipeline asks the registry for applicable scanners and runs them.

**When to use:** For all scanning modules. Enables adding new ecosystem support without touching existing scanners.

**Example:**
```typescript
// Source: Architecture research + verified patterns
interface Scanner<TResult> {
  name: string;
  category: ScanCategory;
  appliesTo(repoRoot: string): Promise<boolean>;
  scan(repoRoot: string, context: ScanContext): Promise<ScanResult<TResult>>;
}

interface ScanResult<T> {
  data: T;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  warnings: string[];
  errors: string[];
}

type ScanCategory = 'stack' | 'git-conventions' | 'code-conventions' | 'structure' | 'patterns' | 'schema' | 'workflows' | 'dependencies' | 'testing';
```

### Pattern 2: Category-by-Category Confirmation

**What:** After scanning, present results one category at a time. Each category must be confirmed before moving on. Field-level editing within each category.

**When to use:** Always during init. This is the mandatory confirmation flow.

**Example using @clack/prompts:**
```typescript
// Source: @clack/prompts README + official docs
import { intro, outro, group, select, text, confirm, spinner, isCancel, log } from '@clack/prompts';

async function runWalkthrough(scanResults: ScanContext): Promise<UserOverrides> {
  intro('SkillTrees - Project Scanner');

  // Step 1: Stack
  const stackConfirmed = await presentCategory('Stack Detection', scanResults.stack, {
    fields: ['language', 'framework', 'runtime', 'packageManager', 'testCommand', 'lintCommand'],
    editField: async (field, currentValue, confidence) => {
      if (confidence === 'LOW') {
        return await text({
          message: `${field} (low confidence - please verify):`,
          initialValue: currentValue,
        });
      }
      const action = await select({
        message: `${field}: ${currentValue} [${confidence}]`,
        options: [
          { value: 'accept', label: `Accept: ${currentValue}` },
          { value: 'edit', label: 'Edit this value' },
        ],
      });
      if (action === 'edit') {
        return await text({ message: `Enter ${field}:`, initialValue: currentValue });
      }
      return currentValue;
    },
  });

  // ... repeat for each category in order

  // Final summary
  log.info('=== Final Summary ===');
  // ... display all confirmed values
  const proceed = await confirm({ message: 'Proceed with generation?' });

  outro(proceed ? 'Generating configurations...' : 'Cancelled.');
  return overrides;
}
```

### Pattern 3: Marker-File Heuristic Detection

**What:** Stack detection by checking for known marker files and parsing their contents. Weighted: root-level markers rank higher than nested ones.

**Example:**
```typescript
// Source: Architecture research; GitHub Linguist approach
interface StackMarker {
  file: string;
  weight: number;  // Higher = more authoritative
  check?: (parsed: unknown) => boolean;
  indicates: {
    language: string;
    framework?: string;
    runtime?: string;
    packageManager?: string;
  };
}

const MARKERS: StackMarker[] = [
  // Root-level markers (high weight)
  { file: 'package.json', weight: 10, indicates: { language: 'TypeScript/JavaScript', runtime: 'Node.js', packageManager: 'npm' } },
  { file: 'Cargo.toml', weight: 10, indicates: { language: 'Rust', runtime: 'Native', packageManager: 'cargo' } },
  { file: 'go.mod', weight: 10, indicates: { language: 'Go', runtime: 'Native', packageManager: 'go modules' } },
  { file: 'pom.xml', weight: 10, indicates: { language: 'Java', runtime: 'JVM', packageManager: 'Maven' } },
  { file: 'requirements.txt', weight: 8, indicates: { language: 'Python', runtime: 'CPython' } },
  { file: 'pyproject.toml', weight: 10, indicates: { language: 'Python', runtime: 'CPython' } },
  // Framework-specific (check dependencies)
  { file: 'package.json', weight: 12, check: (pkg: any) => 'next' in (pkg.dependencies || {}), indicates: { language: 'TypeScript/JavaScript', framework: 'Next.js', runtime: 'Node.js' } },
  { file: 'package.json', weight: 12, check: (pkg: any) => 'react' in (pkg.dependencies || {}) && !('next' in (pkg.dependencies || {})), indicates: { language: 'TypeScript/JavaScript', framework: 'React', runtime: 'Node.js' } },
  // ... extensible
];
```

### Pattern 4: Graceful Degradation

**What:** Each scanner is wrapped in try-catch. Failed scanners produce warnings but don't block the pipeline. Results are partial but usable.

**Example:**
```typescript
async function runScanners(scanners: Scanner<unknown>[], context: ScanContext): Promise<ScanContext> {
  const results: ScanContext = { ...context, warnings: [] };

  for (const scanner of scanners) {
    try {
      const result = await scanner.scan(context.repoRoot, context);
      results[scanner.category] = result;
    } catch (error) {
      results.warnings.push(`Scanner "${scanner.name}" failed: ${error.message}. Skipping.`);
      log.warn(`Scanner "${scanner.name}" failed: ${error.message}`);
    }
  }

  return results;
}
```

### Anti-Patterns to Avoid
- **Monolithic scanner:** One giant function detecting everything -- impossible to test, extend, or run in parallel
- **Generating files during scanning:** Must complete all scanning before generation; enables dry-run and user confirmation
- **Full AST parsing for stack detection:** Use marker files first; AST parsing is for deep analysis only (Phase 5)
- **Hardcoded if/else chains for stack detection:** Use data-driven marker database instead
- **Reading every file:** Sample-based analysis for conventions; marker files for stack detection

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Git history analysis | Custom git log parsing via shell | simple-git `.log()` with options | Handles edge cases (encoding, special chars, large repos); TypeScript types |
| File globbing | Manual recursive directory walk | fast-glob with ignore patterns | Handles symlinks, .gitignore, platform differences, performance |
| YAML parsing | Regex-based YAML extraction | js-yaml `load()` | YAML spec is complex; anchors, multiline, flow vs block |
| TOML parsing | Regex-based TOML extraction | smol-toml `parse()` | TOML 1.0 has nuanced quoting and table rules |
| Interactive prompts | Custom readline/stdin handling | @clack/prompts | Handles terminal modes, color, cancellation, accessibility |
| Terminal colors | ANSI escape sequences | picocolors | Handles NO_COLOR, CI detection, terminal capability detection |
| Schema validation | Manual type checking | Zod schemas | Type inference, error messages, composability |
| Plugin format | Custom postinstall symlink scripts | Claude Code plugin system | Official, maintained, handles namespacing, updates, caching |

**Key insight:** The Claude Code plugin system handles skill registration, namespacing, discovery, and distribution. Do not implement custom registration logic.

## Common Pitfalls

### Pitfall 1: CLAUDE.md Token Budget Explosion
**What goes wrong:** Generated CLAUDE.md exceeds 200 lines / 2,000 tokens, consuming Claude's context window before the user types anything.
**Why it happens:** Temptation to dump all scan results into CLAUDE.md.
**How to avoid:** Hard cap at 200 lines. Move detailed maps to separate reference files in `.claude/skills/` that load on-demand. Measure token count during generation.
**Warning signs:** CLAUDE.md exceeds 200 lines; users report Claude "forgetting" instructions.

### Pitfall 2: False Positive Stack Detection in Polyglot Repos
**What goes wrong:** Scanner misidentifies primary stack due to vendored deps, docs sites, or test fixtures having their own marker files.
**Why it happens:** Flat file scanning without understanding project hierarchy.
**How to avoid:** Weighted hierarchical detection (root > nested). Cross-validate markers. Check source file counts. Always present results for user confirmation.
**Warning signs:** More than 3-4 "primary" technologies detected; configs reference unused frameworks.

### Pitfall 3: Git Convention Misreads from Bot Commits
**What goes wrong:** Tool infers conventions from Dependabot, Renovate, or CI bot commits instead of human commits.
**Why it happens:** Bots may constitute 40%+ of commit history.
**How to avoid:** Filter known bot authors before analysis. Weight recent commits (last 3-6 months) heavily. Check for config files (.commitlintrc, .czrc) first. Show confidence levels.
**Warning signs:** Bot commits >20% of analyzed history; two competing patterns at 30%+.

### Pitfall 4: Scanning node_modules / vendor / dist
**What goes wrong:** Scanner reads thousands of files in dependency directories, causing extreme slowness.
**Why it happens:** fast-glob without proper ignore patterns traverses everything.
**How to avoid:** Always exclude `node_modules`, `vendor`, `dist`, `build`, `.git`, `__pycache__`, `.venv` from scanning. Use `.gitignore` patterns as baseline exclusion list.
**Warning signs:** Scan takes >30 seconds on medium repos; memory usage spikes.

### Pitfall 5: Blocking Prompts in Non-Interactive Environments
**What goes wrong:** @clack/prompts blocks waiting for stdin input when running in CI or non-interactive terminals.
**Why it happens:** Scanner invoked without a TTY attached.
**How to avoid:** Detect `process.stdout.isTTY` before launching interactive prompts. In non-interactive mode, either abort with a helpful message or use all detected defaults without confirmation (only in dry-run mode per deferred decisions).
**Warning signs:** Process hangs in CI; no output visible.

### Pitfall 6: symlink Issues with Plugin Registration
**What goes wrong:** Claude Code has known issues with symlinked skill directories -- skill discovery shows errors but execution works.
**Why it happens:** Plugin caching copies files; symlinks outside the plugin directory break.
**How to avoid:** Use the official plugin format with all files inside the plugin directory. Do not reference files outside the plugin root with `../`. Use `${CLAUDE_PLUGIN_ROOT}` for paths in hooks and scripts.
**Warning signs:** "Initialization error" messages when invoking skills; skills work but with warnings.

## Code Examples

### Setting Up the Plugin Package

```json
// package.json
{
  "name": "skilltrees",
  "version": "1.0.0",
  "type": "module",
  "description": "Auto-detect stack, conventions, and structure from any repo for Claude Code",
  "bin": {
    "skilltrees": "./dist/cli.js"
  },
  "files": [
    "dist/",
    ".claude-plugin/",
    "skills/"
  ],
  "engines": {
    "node": ">=20"
  },
  "scripts": {
    "build": "tsup",
    "dev": "tsx watch src/cli.ts",
    "test": "vitest",
    "test:run": "vitest run"
  }
}
```

### tsup Configuration

```typescript
// tsup.config.ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/cli.ts'],
  format: ['esm'],
  dts: false,   // CLI tool, no library consumers
  clean: true,
  target: 'node20',
  shims: false,
  banner: {
    js: '#!/usr/bin/env node',
  },
});
```

### Simple-git for Convention Detection

```typescript
// Source: simple-git npm docs + TypeScript types
import simpleGit, { SimpleGit, LogResult } from 'simple-git';

const KNOWN_BOTS = [
  'dependabot[bot]', 'renovate[bot]', 'github-actions[bot]',
  'greenkeeper[bot]', 'snyk-bot', 'codecov[bot]',
  'semantic-release-bot', 'mergify[bot]',
];

async function analyzeGitConventions(repoRoot: string): Promise<GitConventionResult> {
  const git: SimpleGit = simpleGit(repoRoot);

  // Get recent commits, filtering bots
  const log: LogResult = await git.log({
    maxCount: 200,
    '--format': '%H|%an|%ae|%s|%aI',
  });

  const humanCommits = log.all.filter(
    commit => !KNOWN_BOTS.some(bot =>
      commit.author_email.includes(bot) || commit.author_name.includes(bot)
    )
  );

  // Weight recent commits more heavily
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const weighted = humanCommits.map(commit => ({
    ...commit,
    weight: new Date(commit.date) > sixMonthsAgo ? 3 : 1,
  }));

  // Detect commit message patterns
  const patterns = detectCommitPatterns(weighted);

  // Detect branch naming from git branch --all
  const branches = await git.branch(['-a']);
  const branchPatterns = detectBranchPatterns(Object.keys(branches.branches));

  return { commitFormat: patterns, branchNaming: branchPatterns };
}
```

### @clack/prompts Category Walkthrough

```typescript
// Source: @clack/prompts official docs
import * as p from '@clack/prompts';

async function confirmStackDetection(
  detected: StackResult
): Promise<StackResult> {
  p.log.step('Stack Detection Results');

  const edits: Record<string, string> = {};

  for (const [field, value] of Object.entries(detected.fields)) {
    const confidence = detected.confidence[field];
    const symbol = confidence === 'HIGH' ? '[H]' : confidence === 'MEDIUM' ? '[M]' : '[L]';

    if (confidence === 'LOW') {
      // LOW confidence: ask user directly with best guess as default
      const userValue = await p.text({
        message: `${field} ${symbol} (please verify):`,
        initialValue: value,
        validate: (v) => v.length === 0 ? 'Value required' : undefined,
      });
      if (p.isCancel(userValue)) process.exit(0);
      edits[field] = userValue as string;
    } else {
      // HIGH/MEDIUM: show value, offer edit
      const action = await p.select({
        message: `${field}: ${value} ${symbol}`,
        options: [
          { value: 'accept', label: `Accept: ${value}`, hint: confidence },
          { value: 'edit', label: 'Edit this value' },
        ],
      });
      if (p.isCancel(action)) process.exit(0);
      if (action === 'edit') {
        const newValue = await p.text({
          message: `Enter ${field}:`,
          initialValue: value,
        });
        if (p.isCancel(newValue)) process.exit(0);
        edits[field] = newValue as string;
      }
    }
  }

  return applyEdits(detected, edits);
}
```

### fast-glob with Proper Exclusions

```typescript
// Source: fast-glob npm docs
import fg from 'fast-glob';

const DEFAULT_IGNORE = [
  '**/node_modules/**',
  '**/vendor/**',
  '**/dist/**',
  '**/build/**',
  '**/.git/**',
  '**/__pycache__/**',
  '**/.venv/**',
  '**/venv/**',
  '**/.next/**',
  '**/target/**',      // Rust/Java
  '**/coverage/**',
  '**/.cache/**',
];

async function discoverFiles(repoRoot: string, patterns: string[]): Promise<string[]> {
  return fg(patterns, {
    cwd: repoRoot,
    ignore: DEFAULT_IGNORE,
    dot: false,          // Skip dotfiles by default
    onlyFiles: true,
    absolute: false,     // Relative paths for portability
    followSymbolicLinks: false,  // Prevent escaping repo boundary
  });
}

async function discoverMarkerFiles(repoRoot: string): Promise<string[]> {
  return fg([
    'package.json', 'Cargo.toml', 'go.mod', 'pom.xml', 'build.gradle',
    'pyproject.toml', 'requirements.txt', 'Gemfile', '*.csproj', '*.sln',
    'Makefile', 'CMakeLists.txt', 'composer.json', 'mix.exs',
  ], {
    cwd: repoRoot,
    ignore: DEFAULT_IGNORE,
    dot: false,
    deep: 3,  // Limit depth to avoid scanning deep into monorepo workspaces
  });
}
```

### Zod 4 for Scan Result Validation

```typescript
// Source: Zod v4 release notes + API docs
import { z } from 'zod/mini';

const ConfidenceLevel = z.enum(['HIGH', 'MEDIUM', 'LOW']);

const StackResultSchema = z.object({
  language: z.string(),
  framework: z.optional(z.string()),
  runtime: z.string(),
  packageManager: z.optional(z.string()),
  testCommand: z.optional(z.string()),
  lintCommand: z.optional(z.string()),
  buildCommand: z.optional(z.string()),
  confidence: z.record(z.string(), ConfidenceLevel),
});

const GitConventionSchema = z.object({
  commitFormat: z.object({
    pattern: z.string(),
    description: z.string(),
    examples: z.array(z.string()),
    confidence: ConfidenceLevel,
  }),
  branchNaming: z.object({
    pattern: z.string(),
    description: z.string(),
    examples: z.array(z.string()),
    confidence: ConfidenceLevel,
  }),
});

// Validate scan output before presenting to user
function validateScanResult(raw: unknown): StackResult {
  return StackResultSchema.parse(raw);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Loose skills in `~/.claude/skills/` | Claude Code plugin system with `.claude-plugin/plugin.json` | Late 2025 | Proper namespacing, versioning, marketplace distribution |
| Postinstall symlink registration | npm as plugin source in marketplace | Late 2025 | Cleaner install, no symlink issues, official support |
| `~/.claude/commands/` | `skills/` directories with SKILL.md | 2025 | Skills supersede commands; commands still work but skills have more features |
| Zod 3 method chaining | Zod 4 mini with standalone functions | 2025 | 6.5x faster; `z.optional(z.string())` instead of `z.string().optional()` |
| Commander 14 (current) | Commander 15 (ESM-only, May 2026) | Coming | Commander 14 is safe for now; 15 drops CJS support |

**Deprecated/outdated:**
- `~/.claude/commands/` directory: Still works but skills are preferred; skills add frontmatter control, supporting files, subagent execution
- Zod 3: No reason to use; v4 is faster and has mini variant
- chalk: Replaced by picocolors for CLI tools (2x faster, smaller)

## Plugin Distribution Strategy

### Recommended: Plugin as npm Package

The cleanest distribution path for SkillTrees:

1. **Package structure:** npm package with `.claude-plugin/plugin.json` and `skills/` at the root
2. **Installation:** Users install via marketplace entry pointing to npm, or via `--plugin-dir` after `npm install -g`
3. **Namespace:** Plugin name `"st"` creates `/st:init-project`, `/st:cleanup` namespace automatically
4. **Updates:** Version bumps in npm trigger marketplace update detection

### Postinstall as Backup

If the plugin marketplace is not available or the user prefers manual setup:

```json
// package.json scripts
{
  "postinstall": "node ./scripts/register.mjs"
}
```

The `register.mjs` script would:
1. Check if `~/.claude/` exists
2. Copy plugin directory to `~/.claude/plugins/skilltrees/` (not symlink -- avoids known issues)
3. Log instructions for adding the plugin if manual steps needed

### Both Paths Should Be Supported

The plugin format works for both marketplace distribution AND direct `--plugin-dir` loading. Build the plugin format first; the distribution mechanism is separate.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.x |
| Config file | `vitest.config.ts` (Wave 0) |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SCAN-01 | Stack detection from marker files | unit | `npx vitest run src/scanners/stack/ -t "stack detection"` | Wave 0 |
| SCAN-02 | File structure mapping | unit | `npx vitest run src/scanners/structure/ -t "structure"` | Wave 0 |
| SCAN-03 | Commit convention detection | unit | `npx vitest run src/scanners/conventions/git -t "commit"` | Wave 0 |
| SCAN-04 | Branch naming detection | unit | `npx vitest run src/scanners/conventions/git -t "branch"` | Wave 0 |
| SCAN-05 | Code convention detection | unit | `npx vitest run src/scanners/conventions/code -t "code conventions"` | Wave 0 |
| SCAN-06 | Build/test/lint command detection | unit | `npx vitest run src/scanners/stack/ -t "commands"` | Wave 0 |
| SCAN-07 | ORM/DB schema detection | unit | `npx vitest run src/scanners/schema/ -t "schema"` | Wave 0 |
| SCAN-11 | Confirmation walkthrough | integration | `npx vitest run src/prompts/ -t "walkthrough"` | Wave 0 |
| SCAN-12 | Bot filtering + recency weighting | unit | `npx vitest run src/scanners/conventions/ -t "bot filter"` | Wave 0 |
| SCAN-14 | Partial pattern detection | unit | `npx vitest run src/scanners/patterns/ -t "partial"` | Wave 0 |
| SCAN-17 | Graceful degradation | unit | `npx vitest run src/pipeline/ -t "graceful"` | Wave 0 |
| SCAN-18 | Project-type presets | unit | `npx vitest run src/scanners/presets/ -t "preset"` | Wave 0 |
| SCAN-19 | Test gap analysis | unit | `npx vitest run src/scanners/testing/ -t "gap"` | Wave 0 |
| SCAN-20 | Deprecated deps detection | unit | `npx vitest run src/scanners/dependencies/ -t "deprecated"` | Wave 0 |
| UX-03 | Dry-run mode | integration | `npx vitest run src/pipeline/ -t "dry-run"` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `vitest.config.ts` -- Vitest configuration
- [ ] `tsconfig.json` -- TypeScript configuration
- [ ] `tests/fixtures/` -- Sample repo fixtures for scanner testing (minimal package.json, Cargo.toml, go.mod repos)
- [ ] `tests/helpers/` -- Test utilities (mock git repos, temp directories)
- [ ] Framework install: `npm install -D vitest`

## Open Questions

1. **Commander.js role in plugin-only architecture**
   - What we know: The tool is a Claude Code plugin, not a standalone CLI. Skills invoke the scanner via `node dist/cli.js scan`.
   - What's unclear: Whether Commander.js is needed at all, or if a simpler argument parser (or Zod schema for args) suffices for the internal CLI entry point.
   - Recommendation: Use Commander.js minimally for the internal `scan` subcommand. It provides clean `--dry-run`, `--cwd` flag handling. The overhead is near-zero (18ms startup, 0 deps).

2. **Plugin marketplace vs postinstall registration**
   - What we know: Claude Code supports npm as a plugin source. Marketplace entries can point to npm packages. Postinstall symlinks have known issues.
   - What's unclear: Whether users can install a plugin from npm without a marketplace entry (e.g., just `--plugin-dir` after global install), or if a marketplace is required.
   - Recommendation: Support both paths. The plugin format works for `--plugin-dir` (local) and marketplace (npm source). Ship instructions for both. The postinstall script can copy (not symlink) plugin files to `~/.claude/plugins/`.

3. **SCAN-07/08/09/10 depth in Phase 1**
   - What we know: These requirements (schema mapping, workflow tracing, dependency graphs, purity boundaries) are listed in Phase 1 but are HIGH complexity features.
   - What's unclear: Whether Phase 1 needs full implementations or just detection/scaffolding.
   - Recommendation: Phase 1 should implement detection (finding ORM models, route files, etc.) and basic mapping. Deep analysis (full schema relationships, complete call graphs) should be scaffolded with stubs and completed in Phase 5 per the roadmap's "Deep Analysis" phase.

## Sources

### Primary (HIGH confidence)
- [Claude Code Skills Documentation](https://code.claude.com/docs/en/skills) -- Skill format, SKILL.md structure, frontmatter, invocation control, `$ARGUMENTS`, `${CLAUDE_PLUGIN_ROOT}`
- [Claude Code Plugins Documentation](https://code.claude.com/docs/en/plugins) -- Plugin structure, `.claude-plugin/plugin.json` manifest, namespacing, distribution
- [Claude Code Plugin Marketplaces](https://code.claude.com/docs/en/plugin-marketplaces) -- npm as plugin source, marketplace.json format, version management
- [@clack/prompts README](https://github.com/bombshell-dev/clack/blob/main/packages/prompts/README.md) -- Full API: group, text, confirm, select, multiselect, spinner, tasks, log
- [Commander.js npm](https://www.npmjs.com/package/commander) -- v14.x API, Node.js 20+ requirement
- [Zod v4 release notes](https://zod.dev/v4) -- Mini variant, API changes from v3, performance benchmarks
- [simple-git npm](https://www.npmjs.com/package/simple-git) -- `.log()`, `.branch()`, TypeScript support
- [fast-glob GitHub](https://github.com/mrmlnc/fast-glob) -- Ignore patterns, performance, async API

### Secondary (MEDIUM confidence)
- [Inside Claude Code Skills](https://mikhail.io/2025/10/claude-code-skills/) -- Skill discovery mechanism, metadata preloading, tool invocation internals
- [Claude Code symlink issues](https://github.com/anthropics/claude-code/issues/25367) -- Known symlink validation bugs; recommends copy over symlink
- [Plugin symlink duplicate commands issue](https://github.com/anthropics/claude-code/issues/23819) -- Namespace collision with symlinks

### Tertiary (LOW confidence)
- Commander 15 ESM-only timeline (May 2026) -- from GitHub releases page, subject to change

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all libraries verified via npm with current versions
- Architecture: HIGH - plugin format verified against official Claude Code docs; pipeline pattern well-established
- Plugin distribution: HIGH - npm source type documented in official Claude Code plugin marketplace docs
- Pitfalls: HIGH - each sourced from documented issues (symlink bugs, token budget analysis, bot filtering)
- Deep analysis scanners (SCAN-07/08/09/10): MEDIUM - detection is straightforward but full analysis depth needs further research

**Research date:** 2026-03-06
**Valid until:** 2026-04-06 (stable domain; Claude Code plugin format may evolve)
