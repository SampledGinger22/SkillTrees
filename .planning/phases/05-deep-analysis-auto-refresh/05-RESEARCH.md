# Phase 5: Deep Analysis & Auto-Refresh - Research

**Researched:** 2026-03-13
**Domain:** Scanner deepening, map generation, CLI extension, operational tooling
**Confidence:** HIGH

## Summary

Phase 5 extends SkillTrees' existing shallow scanners (schema, workflow, dependency, purity) into deep analysis engines that produce Claude-agent-optimized markdown map files in `.claude/maps/`. The phase also adds three CLI subcommands (`status`, `refresh`, `journal`), a decision journal system, session continuity documentation, and atomic commit guidance in skills.

The codebase is well-structured for this work. All four scanners exist with clear interfaces (`Scanner<TResult>`, `ScanResult<T>`), the CLI uses Commander.js with a single `scan` command ready for subcommand additions, the state system (`loadState`/`saveState`) handles persistence, and the writer pipeline accumulates `GeneratedFile[]` objects. The key implementation pattern is: deepen scanner result types (backward-compatible), add map generator functions that consume deepened results, wire map generators into the writer pipeline, and add CLI commands as thin state/file readers.

**Primary recommendation:** Organize work into four waves: (1) deepen scanners and extend types, (2) build map generators and wire into writer, (3) add skill phase instructions for refresh triggers plus convention drift, (4) add CLI commands and operational tooling (decision journal, session continuity, atomic commits).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Map format:** Claude-agent-optimized markdown with YAML frontmatter (`refreshed-at`, `triggered-by`, `scanner-version`, `domain`)
- **Map location:** Gitignored `.claude/maps/` directory, one file per domain (`schema-map.md`, `workflow-map.md`, `dependency-map.md`, `purity-map.md`)
- **Cross-linking:** Maps reference each other inline (e.g., `see schema-map.md#User`)
- **Scanner deepening:** Extend existing Phase 1 scanners, backward-compatible result types
  - Schema: constraints, indexes, cascade rules, validators, column types
  - Workflow: middleware chains, auth guards, error handlers, response transformers
  - Dependency: transitive consumers, test coverage per node, impact radius metrics
  - Purity: effect categories (I/O, network, DB, state mutation), boundary crossing points
- **Refresh timing:** Full refresh at task start (skill phase instruction), incremental pre-push (create-pr skill phase), all four domains refresh together, always-refresh model
- **Convention drift:** Inline "Drift" section within each map file, resets on each refresh
- **Hook mechanics:** No PostToolUse hooks; refresh logic lives in skill phase instructions
- **Session pause/resume (OPS-02):** No custom infrastructure; generated CLAUDE.md section + existing state persistence
- **Decision journal (OPS-04):** `.claude/decisions/` directory with frontmatter-heavy ADR template, TPM agent references it
- **Atomic commits (OPS-05):** Instruction-based enforcement in skills, optional `.commitlintrc` template for compliance projects
- **CLI commands (OPS-06):** `skilltrees status`, `skilltrees refresh`, `skilltrees journal` as Commander.js subcommands

### Claude's Discretion
- Exact scanner deepening implementation (what regex/parsing to add per scanner)
- Map file internal structure (sections, headings, cross-link format)
- How `skilltrees refresh` invokes scanners without the full pipeline
- CLI output formatting for status/journal commands
- Decision template exact field set beyond the specified frontmatter
- How incremental pre-push refresh determines which domains are affected by git diff

### Deferred Ideas (OUT OF SCOPE)
- Wave-based parallel execution of independent agent tasks (OPS-01) -- Phase 6
- MCP server references in agent configs (Jira for TPM, GitHub for PR reviewer) -- Phase 6
- CodeRabbit background monitoring agent (hooks + polling) -- Phase 6
- AST-level code parsing for deeper component detection (ADV-01) -- v2
- Monorepo per-workspace scanning and generation (ADV-02) -- v2
- Cross-service dependency mapping for microservice architectures (ADV-03) -- v2
- Configurable skill prefix (let users choose instead of /st:) -- future enhancement
- Pre-commit hook enforcement for atomic commits (opt-in for compliance projects) -- future enhancement
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DEEP-01 | DB schema maps with tables, column types, relationships, indexes, constraints | Deepen `SchemaScanner` result types; add constraint/index parsing to Prisma/TypeORM/Django parsers; map generator produces `schema-map.md` |
| DEEP-02 | Workflow maps trace full request lifecycle | Deepen `WorkflowScanner` with middleware/auth/error parsing; map generator produces `workflow-map.md` |
| DEEP-03 | Dependency impact maps with callers, transitive consumers, test coverage | Deepen `DependencyGraphScanner` with transitive analysis; map generator produces `dependency-map.md` |
| DEEP-04 | Purity boundary maps with effect categories | Deepen `PurityScanner` with effect categorization; map generator produces `purity-map.md` |
| DEEP-05 | All maps include freshness timestamps | YAML frontmatter with `refreshed-at` ISO timestamp on every map file |
| HOOK-01 | Hooks detect file changes and trigger targeted map updates | Skill phase instructions trigger refresh; `skilltrees refresh` command for manual trigger |
| HOOK-02 | Hook-triggered updates use incremental diffing | Pre-push refresh uses `git diff` to determine changed files; per-domain impact detection |
| HOOK-03 | Convention drift detection | Inline "Drift" section in each map file comparing current code to established patterns |
| HOOK-04 | All hooks include freshness timestamps | YAML frontmatter `refreshed-at` + `triggered-by` on every map file refresh |
| OPS-02 | Session pause/resume with context handoff | CLAUDE.md "Session Continuity" section referencing `skilltrees-state.json` and `.claude/maps/` |
| OPS-04 | Decision journal with ADR pattern | `.claude/decisions/` directory, frontmatter-heavy template, TPM agent references |
| OPS-05 | Atomic git commits per task | Instruction-based in skills, optional `.commitlintrc` template for compliance projects |
| OPS-06 | Central CLI utility for state management | `skilltrees status`, `skilltrees refresh`, `skilltrees journal` subcommands |
</phase_requirements>

## Standard Stack

### Core (Already in Project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Commander.js | ^14.0.0 | CLI framework | Already used for `scan` command; add subcommands |
| fast-glob | ^3.3.0 | File discovery | Already used by all scanners via `discoverFiles()` |
| simple-git | ^3.32.0 | Git operations | Already a dependency; needed for `git diff` in incremental refresh |
| picocolors | ^1.1.0 | Terminal coloring | Already used; CLI output formatting for status/journal |
| js-yaml | ^4.1.0 | YAML parsing | Already used; reading map frontmatter if needed |

### Supporting (Already in Project)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @clack/prompts | ^1.1.0 | Terminal UI | Not needed for Phase 5 CLI commands (they are non-interactive) |
| zod | ^3.24.0 | Schema validation | Optional: validate ADR frontmatter if desired |

### No New Dependencies Needed
Phase 5 requires zero new npm packages. All functionality builds on existing dependencies:
- `simple-git` for `git diff` in incremental refresh
- `fast-glob` for file discovery in scanners
- `commander` for CLI subcommands
- `picocolors` for CLI output formatting
- `node:fs/promises` for map file I/O

## Architecture Patterns

### Recommended Project Structure (New Files)
```
src/
  scanners/
    schema/detector.ts          # MODIFY: deepen SchemaModel, add constraint/index parsing
    workflows/detector.ts       # MODIFY: deepen RouteInfo, add middleware/auth parsing
    dependencies/graph.ts       # MODIFY: deepen DependencyGraphResult, add transitive analysis
    purity/classifier.ts        # MODIFY: deepen ModuleClassification, add effect categories
  maps/
    generator.ts                # NEW: orchestrates all 4 map generators, produces GeneratedFile[]
    schema-map.ts               # NEW: renders schema-map.md from deepened SchemaResult
    workflow-map.ts             # NEW: renders workflow-map.md from deepened WorkflowResult
    dependency-map.ts           # NEW: renders dependency-map.md from deepened DependencyGraphResult
    purity-map.ts               # NEW: renders purity-map.md from deepened PurityResult
    drift.ts                    # NEW: convention drift detection logic per domain
    frontmatter.ts              # NEW: shared YAML frontmatter builder for map files
    refresh.ts                  # NEW: refresh orchestration (full + incremental via git diff)
  cli/
    status.ts                   # NEW: `skilltrees status` command handler
    refresh.ts                  # NEW: `skilltrees refresh` command handler
    journal.ts                  # NEW: `skilltrees journal` command handler
  output/generators/
    decision-template.ts        # NEW: ADR template generator
    session-continuity.ts       # NEW: CLAUDE.md session continuity section
    commitlint-template.ts      # NEW: optional .commitlintrc template
  cli.ts                        # MODIFY: add status, refresh, journal subcommands
  state/types.ts                # MODIFY: extend PersistedState with map metadata
  output/writer.ts              # MODIFY: add map generation + .gitignore update
```

### Pattern 1: Scanner Type Extension (Backward-Compatible)
**What:** Extend existing result interfaces with optional deep fields
**When to use:** All four scanner deepenings
**Example:**
```typescript
// Existing (Phase 1) -- unchanged
export interface SchemaModel {
  name: string;
  fields: Array<{ name: string; type: string }>;
  relationships: Array<{ target: string; type: 'one-to-one' | 'one-to-many' | 'many-to-many' }>;
}

// Extended (Phase 5) -- optional deep fields
export interface SchemaModel {
  name: string;
  fields: Array<{
    name: string;
    type: string;
    // Deep fields (optional for backward compat)
    columnType?: string;      // e.g., 'VARCHAR(255)', 'INT'
    nullable?: boolean;
    defaultValue?: string;
    unique?: boolean;
  }>;
  relationships: Array<{
    target: string;
    type: 'one-to-one' | 'one-to-many' | 'many-to-many';
    cascadeDelete?: boolean;
    cascadeUpdate?: boolean;
  }>;
  // Deep analysis fields
  indexes?: Array<{ columns: string[]; unique: boolean; name?: string }>;
  constraints?: Array<{ type: string; columns: string[]; expression?: string }>;
  validators?: Array<{ field: string; rule: string }>;
}
```

### Pattern 2: Map Generator Function Signature
**What:** Map generators follow the established `(data) => string` line-builder pattern
**When to use:** All four map generators
**Example:**
```typescript
import { buildMapFrontmatter } from './frontmatter.js';

export function renderSchemaMap(
  schemaResult: SchemaResult,
  triggeredBy: string,
  adoptedPatterns: string[],
): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push(buildMapFrontmatter({
    domain: 'schema',
    triggeredBy,
    scannerVersion: '1.0.0',
  }));

  // Content sections
  lines.push('# Schema Map');
  lines.push('');

  for (const model of schemaResult.models) {
    lines.push(`## ${model.name}`);
    // ... render fields, relationships, indexes, constraints
  }

  // Convention drift section (only if drift detected)
  const drift = detectSchemaDrift(schemaResult, adoptedPatterns);
  if (drift.length > 0) {
    lines.push('## Drift');
    for (const d of drift) {
      lines.push(`- ${d}`);
    }
  }

  return lines.join('\n');
}
```

### Pattern 3: Refresh Orchestration
**What:** Single entry point runs all four scanners and produces all four maps
**When to use:** Both full refresh (task start) and incremental refresh (pre-push)
**Example:**
```typescript
export async function refreshMaps(
  repoRoot: string,
  triggeredBy: string,
  options?: { changedFiles?: string[] },
): Promise<{ maps: GeneratedFile[]; state: MapRefreshState }> {
  // Run deepened scanners
  const context = createScanContext(repoRoot, {});
  const registry = new ScannerRegistry();
  // Register only the 4 deep scanners
  registry.register(new SchemaScanner());
  registry.register(new WorkflowScanner());
  registry.register(new DependencyGraphScanner());
  registry.register(new PurityScanner());

  const result = await runPipeline(registry, context);

  // Generate map files
  const maps = generateAllMaps(result, triggeredBy, adoptedPatterns);

  return { maps, state: { refreshedAt: new Date().toISOString(), triggeredBy } };
}
```

### Pattern 4: CLI Subcommand (Thin Reader)
**What:** CLI commands read state and format output; no complex logic
**When to use:** All three new CLI commands
**Example:**
```typescript
// In cli.ts
program
  .command('status')
  .description('Show current SkillTrees state')
  .option('--cwd <path>', 'Working directory', '.')
  .action(async (options: { cwd: string }) => {
    const repoRoot = resolve(options.cwd);
    const state = await loadState(repoRoot);
    if (!state) {
      console.log('No SkillTrees state found. Run `skilltrees scan` first.');
      return;
    }
    // Format and display state info
    displayStatus(state, repoRoot);
  });
```

### Anti-Patterns to Avoid
- **Breaking existing scanner return types:** Always add optional fields, never remove or change required fields
- **Map generators with side effects:** Map generators should be pure functions (string in, string out). File I/O happens in writer/refresh orchestration
- **Complex incremental diffing logic:** For incremental refresh, a simple approach: run all four scanners but scope file discovery to changed files. Don't build partial AST diff engines
- **Interactive CLI commands:** The three new commands (`status`, `refresh`, `journal`) must work non-interactively (no prompts). They're utility commands, not wizards

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Git diff parsing | Custom diff parser | `simple-git` `.diff()` / `.diffSummary()` | Handles edge cases (renames, binary files, encoding) |
| YAML frontmatter | String concatenation for YAML | Shared `buildMapFrontmatter()` utility | Consistent formatting, proper escaping |
| File path matching | Custom glob matching for domain detection | `fast-glob` with pattern arrays | Already used throughout project |
| Terminal formatting | Manual ANSI codes | `picocolors` (already in deps) | Cross-platform terminal support |
| ISO timestamps | Manual date formatting | `new Date().toISOString()` | Standard, consistent format |

## Common Pitfalls

### Pitfall 1: Breaking Backward Compatibility of Scanner Results
**What goes wrong:** Adding required fields to `SchemaModel`, `RouteInfo`, `DependencyGraphResult`, or `ModuleClassification` breaks all existing consumers.
**Why it happens:** Natural tendency to make new fields required.
**How to avoid:** All new fields MUST be optional (`?`). Existing Phase 1 consumers (walkthrough, output generators) never access deep fields. Deep fields are consumed only by map generators.
**Warning signs:** TypeScript errors in existing test files after modifying scanner types.

### Pitfall 2: Scanning All Files During Incremental Refresh
**What goes wrong:** "Incremental" refresh still reads every file, defeating the purpose.
**Why it happens:** Scanners currently iterate all discovered files unconditionally.
**How to avoid:** The refresh orchestrator should pass `changedFiles` to scanners. For pre-push, use `simple-git` `.diffSummary()` to get changed file list. Scanners that don't support filtering still run (graceful fallback), but file-intensive ones (dependency graph, purity) should accept a file filter.
**Warning signs:** Refresh taking as long as full scan even for single-file changes.

### Pitfall 3: Map Files Not Gitignored
**What goes wrong:** Maps get committed, causing merge conflicts across branches.
**Why it happens:** Forgetting to update `.gitignore` during generation.
**How to avoid:** Writer pipeline must append `.claude/maps/` to `.gitignore` during output. Check if entry already exists before appending.
**Warning signs:** `git status` showing `.claude/maps/` files as untracked.

### Pitfall 4: Circular Cross-Links in Maps
**What goes wrong:** Schema map links to workflow map which links back to schema map, creating confusing navigation.
**Why it happens:** Overzealous cross-referencing.
**How to avoid:** Cross-links should be directional: workflow references schema entities (not vice versa). Dependency map references purity classifications. Keep links one-directional where possible.
**Warning signs:** Every map section has multiple links to every other map.

### Pitfall 5: Skill Phase Instructions That Break Skills
**What goes wrong:** Adding map refresh instructions to skill "Before You Begin" changes the skill file structure in a way that breaks `buildSkillFile()`.
**Why it happens:** Skills use `knowledgeValidation` array for "Before You Begin" items.
**How to avoid:** Map refresh instruction should be added to `knowledgeValidation` array items (e.g., `'.claude/maps/'` with instruction to run `skilltrees refresh` if stale) OR as an additional instruction in the first phase. The `SkillDefinition` type does not need structural changes.
**Warning signs:** Gate count mismatch errors from `buildSkillFile()`.

### Pitfall 6: Decision Journal Accumulating Without Bounds
**What goes wrong:** Decision files pile up with no pruning, consuming context window when agents read the journal.
**Why it happens:** ADR pattern is append-only by design.
**How to avoid:** The `skilltrees journal` command shows a summary list, not full content. Agent instructions should say "check recent decisions (last 10)" not "read all decisions". The template is lightweight by design (frontmatter-heavy, minimal prose).
**Warning signs:** `.claude/decisions/` directory with hundreds of files.

## Code Examples

### Deepened SchemaModel with Prisma Constraint Parsing
```typescript
// In parsePrismaSchema, extend field parsing:
const fieldMatch = line.match(/^(\w+)\s+(\w+)(\[\])?\s*(.*)/);
if (!fieldMatch) continue;
const [, fieldName, fieldType, isArray, rest] = fieldMatch;

// Parse modifiers from rest of line
const nullable = !rest.includes('?') ? undefined : true;
const unique = rest.includes('@unique') ? true : undefined;
const defaultMatch = rest.match(/@default\(([^)]+)\)/);
const defaultValue = defaultMatch ? defaultMatch[1] : undefined;

fields.push({
  name: fieldName,
  type: isArray ? `${fieldType}[]` : fieldType,
  nullable,
  unique,
  defaultValue,
});

// Parse @@index and @@unique at model level
const indexRegex = /@@(?:index|unique)\(\[([^\]]+)\]\)/g;
let idxMatch;
while ((idxMatch = indexRegex.exec(body)) !== null) {
  const columns = idxMatch[1].split(',').map(c => c.trim());
  indexes.push({
    columns,
    unique: idxMatch[0].startsWith('@@unique'),
  });
}
```

### Express Middleware Chain Parsing
```typescript
// Deepen parseExpressRoutes to capture middleware
function parseExpressRoutesDeep(content: string, file: string): RouteInfo[] {
  const routes: RouteInfo[] = [];
  const methods = ['get', 'post', 'put', 'delete', 'patch'];

  for (const method of methods) {
    // Match: app.get('/path', middleware1, middleware2, handler)
    const regex = new RegExp(
      `(?:app|router)\\.${method}\\(\\s*['"\`]([^'"\`]+)['"\`]\\s*,\\s*([^)]+)\\)`,
      'g',
    );
    let match;
    while ((match = regex.exec(content)) !== null) {
      const args = match[2].split(',').map(a => a.trim());
      const handler = args[args.length - 1];
      const middleware = args.slice(0, -1);
      routes.push({
        method: method.toUpperCase(),
        path: match[1],
        handler,
        file,
        middleware,       // NEW deep field
        hasAuth: middleware.some(m => /auth|protect|guard|jwt|session/i.test(m)),
        hasValidation: middleware.some(m => /valid|schema|body|param/i.test(m)),
      });
    }
  }
  return routes;
}
```

### Map Frontmatter Builder
```typescript
export interface MapFrontmatter {
  domain: 'schema' | 'workflow' | 'dependency' | 'purity';
  triggeredBy: string;
  scannerVersion: string;
}

export function buildMapFrontmatter(meta: MapFrontmatter): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push(`refreshed-at: "${new Date().toISOString()}"`);
  lines.push(`triggered-by: "${meta.triggeredBy}"`);
  lines.push(`scanner-version: "${meta.scannerVersion}"`);
  lines.push(`domain: ${meta.domain}`);
  lines.push('---');
  return lines.join('\n');
}
```

### Git Diff-Based Domain Detection for Incremental Refresh
```typescript
import simpleGit from 'simple-git';

export async function getAffectedDomains(
  repoRoot: string,
): Promise<{ changedFiles: string[]; domains: Set<string> }> {
  const git = simpleGit(repoRoot);
  const diff = await git.diffSummary(['HEAD']);
  const changedFiles = diff.files.map(f => f.file);

  const domains = new Set<string>();
  for (const file of changedFiles) {
    // Schema files: model/entity/migration files
    if (/schema\.prisma|\.entity\.(ts|js)|models\.py|migration/i.test(file)) {
      domains.add('schema');
    }
    // Workflow files: route/controller/handler files
    if (/route|controller|handler|middleware|app\.(ts|js)|views\.py/i.test(file)) {
      domains.add('workflow');
    }
    // Everything affects dependency and purity
    if (/\.(ts|tsx|js|jsx|mts|mjs|py|java|kt|go|rs)$/.test(file)) {
      domains.add('dependency');
      domains.add('purity');
    }
  }

  return { changedFiles, domains };
}
```

### Decision Template Generator
```typescript
export function generateDecisionTemplate(): GeneratedFile {
  const content = `---
id: ADR-{NNN}
title: {Decision title}
status: proposed
date: ${new Date().toISOString().split('T')[0]}
decided-by: engineer
domain: {architecture|data|api|security|infrastructure|testing}
---

Context: {Why this decision was needed -- 1-2 sentences}

Decision: {What was decided -- 1-2 sentences}

Alternatives: {What was rejected and why -- bullet list}

Impact: {What this affects -- bullet list of files/modules/behaviors}
`;
  return {
    path: '.claude/decisions/TEMPLATE.md',
    content,
    description: 'ADR decision template',
  };
}
```

## State of the Art

| Old Approach (Phase 1) | Current Approach (Phase 5) | Impact |
|------------------------|---------------------------|--------|
| SchemaModel: name, fields, relationships | + indexes, constraints, cascade rules, validators, column types | Maps show full DB schema for Claude |
| RouteInfo: method, path, handler, file | + middleware, auth guards, error handlers | Maps show full request lifecycle |
| DependencyGraph: direct imports only | + transitive consumers, test coverage, impact radius | Maps show blast radius for changes |
| ModuleClassification: pure/effectful binary | + effect categories (I/O, network, DB, mutation) | Maps show what side effects to expect |
| No map files | `.claude/maps/` with 4 domain files | Claude has rich context for every task |
| No refresh mechanism | Skill phase instructions + CLI `refresh` | Maps stay current automatically |
| Single `scan` CLI command | + `status`, `refresh`, `journal` commands | Users can inspect and manage state |

## Open Questions

1. **Transitive dependency depth limit**
   - What we know: Direct imports are parsed. Transitive means "importers of importers."
   - What's unclear: How deep to go? 2 levels? Unlimited? Current `MAX_FILES = 200` limit applies.
   - Recommendation: Default to 2 levels of transitive analysis. Beyond that, impact radius becomes too broad to be useful. Document the depth in map output.

2. **Test coverage mapping strategy**
   - What we know: DEEP-03 requires "test coverage per node" in dependency maps.
   - What's unclear: How to map tests to source files without running coverage tools. Static analysis can detect test imports but not coverage percentage.
   - Recommendation: Use static analysis: if `tests/foo.test.ts` imports `src/foo.ts`, mark `src/foo.ts` as "has tests." Report as "tested/untested" boolean per node, not percentage. The existing `TestGapScanner` already does gap analysis -- reference its results.

3. **Convention drift baseline**
   - What we know: Drift compares current code to established conventions (adopted patterns from walkthrough).
   - What's unclear: How to detect drift without re-running the full pattern detector on every refresh.
   - Recommendation: Store adopted pattern signatures in state. During map generation, check if files touched since last scan violate adopted patterns. Lightweight check: verify naming conventions, import patterns, and file organization against adopted rules.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 3.x |
| Config file | `vitest.config.ts` |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DEEP-01 | Schema scanner produces deep fields (indexes, constraints, cascade) | unit | `npx vitest run tests/scanners/schema/detector.test.ts -t "deep" -x` | Existing file, new tests needed |
| DEEP-02 | Workflow scanner produces middleware/auth/error chains | unit | `npx vitest run tests/scanners/workflows/detector.test.ts -t "deep" -x` | Existing file, new tests needed |
| DEEP-03 | Dependency scanner produces transitive consumers + coverage | unit | `npx vitest run tests/scanners/dependencies/graph.test.ts -t "transitive" -x` | Existing file, new tests needed |
| DEEP-04 | Purity scanner produces effect categories | unit | `npx vitest run tests/scanners/purity/classifier.test.ts -t "effect" -x` | Existing file, new tests needed |
| DEEP-05 | Map files include YAML frontmatter with timestamps | unit | `npx vitest run tests/maps/frontmatter.test.ts -x` | Wave 0 |
| HOOK-01 | Refresh orchestrator runs all scanners and produces maps | unit | `npx vitest run tests/maps/refresh.test.ts -x` | Wave 0 |
| HOOK-02 | Incremental refresh uses git diff to scope changes | unit | `npx vitest run tests/maps/refresh.test.ts -t "incremental" -x` | Wave 0 |
| HOOK-03 | Convention drift section appears in maps when drift detected | unit | `npx vitest run tests/maps/drift.test.ts -x` | Wave 0 |
| HOOK-04 | Map frontmatter includes triggered-by field | unit | `npx vitest run tests/maps/frontmatter.test.ts -t "triggered" -x` | Wave 0 |
| OPS-02 | Session continuity section generated in CLAUDE.md | unit | `npx vitest run tests/output/generators/session-continuity.test.ts -x` | Wave 0 |
| OPS-04 | Decision template generated in .claude/decisions/ | unit | `npx vitest run tests/output/generators/decision-template.test.ts -x` | Wave 0 |
| OPS-05 | Atomic commit instructions in skill phases + optional commitlint | unit | `npx vitest run tests/output/generators/commitlint-template.test.ts -x` | Wave 0 |
| OPS-06 | CLI status/refresh/journal commands execute | unit | `npx vitest run tests/cli/ -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/maps/frontmatter.test.ts` -- covers DEEP-05, HOOK-04
- [ ] `tests/maps/schema-map.test.ts` -- covers DEEP-01 map rendering
- [ ] `tests/maps/workflow-map.test.ts` -- covers DEEP-02 map rendering
- [ ] `tests/maps/dependency-map.test.ts` -- covers DEEP-03 map rendering
- [ ] `tests/maps/purity-map.test.ts` -- covers DEEP-04 map rendering
- [ ] `tests/maps/refresh.test.ts` -- covers HOOK-01, HOOK-02
- [ ] `tests/maps/drift.test.ts` -- covers HOOK-03
- [ ] `tests/maps/generator.test.ts` -- covers map orchestration
- [ ] `tests/output/generators/session-continuity.test.ts` -- covers OPS-02
- [ ] `tests/output/generators/decision-template.test.ts` -- covers OPS-04
- [ ] `tests/output/generators/commitlint-template.test.ts` -- covers OPS-05
- [ ] `tests/cli/status.test.ts` -- covers OPS-06
- [ ] `tests/cli/refresh.test.ts` -- covers OPS-06
- [ ] `tests/cli/journal.test.ts` -- covers OPS-06

## Sources

### Primary (HIGH confidence)
- **Existing codebase** -- All scanner implementations, CLI structure, state management, writer pipeline, skill/agent generator patterns read directly from source
- `src/scanners/schema/detector.ts` -- SchemaScanner, SchemaModel, parsePrismaSchema, parseTypeORMEntity, parseDjangoModels
- `src/scanners/workflows/detector.ts` -- WorkflowScanner, RouteInfo, parseExpressRoutes
- `src/scanners/dependencies/graph.ts` -- DependencyGraphScanner, DependencyGraphResult, parseImports
- `src/scanners/purity/classifier.ts` -- PurityScanner, ModuleClassification, EFFECTFUL_IMPORTS
- `src/state/types.ts` -- PersistedState interface
- `src/cli.ts` -- Commander.js program structure
- `src/pipeline/runner.ts` -- runPipeline sequential execution
- `src/output/writer.ts` -- writeOutputFiles, GeneratedFile accumulation
- `src/output/generators/skills/shared.ts` -- SkillDefinition, buildSkillFile, buildRunbook patterns

### Secondary (MEDIUM confidence)
- **simple-git API** -- `.diff()`, `.diffSummary()` used for incremental refresh. Known from training data, consistent with existing project dependency usage.

### Tertiary (LOW confidence)
- None. All findings are based on direct codebase inspection.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- zero new dependencies, all libraries already in project
- Architecture: HIGH -- follows established patterns (scanner interface, generator functions, line-builder, Commander subcommands)
- Pitfalls: HIGH -- derived from direct analysis of existing code structure and type contracts
- Scanner deepening: MEDIUM -- regex patterns for constraint/middleware parsing need validation against real-world codebases

**Research date:** 2026-03-13
**Valid until:** 2026-04-13 (stable -- internal project patterns, no external API dependencies)
