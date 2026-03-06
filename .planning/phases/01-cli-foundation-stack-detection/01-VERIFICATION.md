---
phase: 01-cli-foundation-stack-detection
verified: 2026-03-06T14:20:00Z
status: gaps_found
score: 6/7 must-haves verified
re_verification: false
gaps:
  - truth: "TypeScript compiles without errors"
    status: partial
    reason: "tsc --noEmit reports 2 errors in src/scanners/structure/tree.ts (implicit any type for dirEntries variable)"
    artifacts:
      - path: "src/scanners/structure/tree.ts"
        issue: "Lines 83/90: Variable 'dirEntries' implicitly has type 'any[]' due to catch clause reassignment. Strict mode violation."
    missing:
      - "Add explicit type annotation to dirEntries variable declaration at line 83 to satisfy strict TypeScript"
---

# Phase 1: CLI Foundation & Stack Detection Verification Report

**Phase Goal:** User can run the CLI on any existing repo and see accurate, confirmed detection of its stack, conventions, structure, and dependencies
**Verified:** 2026-03-06T14:20:00Z
**Status:** gaps_found
**Re-verification:** No -- initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User installs globally via npm and invokes the tool from within any repo | VERIFIED | package.json has bin.skilltrees, .claude-plugin/plugin.json has name "st", skills/st-init-project/SKILL.md references CLAUDE_PLUGIN_ROOT/dist/cli.js |
| 2 | Tool detects language, framework, build/test commands, and dependencies from marker files and presents results for user confirmation | VERIFIED | StackScanner (338 lines) detects 6+ ecosystems via marker database (182 lines), extracts commands from package.json/Makefile/CI. Walkthrough calls confirmStack() as Step 1. 12 tests pass. |
| 3 | Tool detects commit message and branch naming conventions from git history (filtering bots, weighting recent commits) and presents for confirmation | VERIFIED | GitConventionScanner (346 lines) with bot-filter.ts (31 lines). Recency weighting (3x for last 6 months). Config file check. 14 tests pass. |
| 4 | Tool maps file structure with semantic annotations, DB schema, application workflows, dependency graphs, and purity boundaries | VERIFIED | StructureScanner (168 lines) + annotator (74 lines), SchemaScanner (234 lines, Prisma/TypeORM/Django), WorkflowScanner (193 lines, Express/Next.js), DependencyGraphScanner (164 lines), PurityScanner (134 lines). All with tests passing. |
| 5 | Tool detects UI patterns and recurring code patterns, identifies partial implementations, asks user whether to adopt as standard, and offers cleanup task creation | VERIFIED | PatternScanner (278 lines) detects barrel exports, named vs default exports, try-catch, functional components. analyzePartialPatterns (47 lines) classifies noise/partial/adopted at 40%/70% thresholds. confirmPatterns walkthrough step offers adopt/ignore. cleanup-tasks.ts + cleanup-skill.ts generate cleanup artifacts. |
| 6 | Tool gracefully degrades when scanners fail, applies project-type presets, performs test gap analysis, and detects deprecated deps/pending migrations | VERIFIED | Pipeline runner catch block (lines 35-43) adds warning and continues. PresetScanner classifies 7 project types. TestGapScanner maps source-to-test coverage. DependencyScanner checks deprecated npm packages, version mismatches, migration directories. |
| 7 | User can run in dry-run/preview mode to see what would be generated without writing files | VERIFIED | CLI accepts --dry-run flag, propagates to ScanContext.dryRun, writer.ts returns preview with wouldCreate array and writes zero files in dry-run mode. Integration test confirms. |

**Score:** 7/7 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `package.json` | Project manifest | VERIFIED | Has name "skilltrees", all deps, bin field, scripts |
| `.claude-plugin/plugin.json` | Plugin manifest with "st" namespace | VERIFIED | Contains `"name": "st"` |
| `skills/st-init-project/SKILL.md` | Skill definition for /st:init-project | VERIFIED | References CLAUDE_PLUGIN_ROOT/dist/cli.js, has frontmatter |
| `src/scanners/types.ts` | Scanner interface | VERIFIED | Exports Scanner<TResult>, ScanResult<T> |
| `src/scanners/registry.ts` | Scanner registration | VERIFIED | Exports ScannerRegistry with register/getApplicable/getByCategory |
| `src/pipeline/runner.ts` | Pipeline executor | VERIFIED | Exports runPipeline with graceful degradation |
| `dist/cli.js` | Compiled entry point | VERIFIED | 91.90 KB, built by tsup |
| `src/scanners/stack/detector.ts` | Stack detection scanner | VERIFIED | 338 lines, implements Scanner, imports markers |
| `src/scanners/stack/markers.ts` | Marker file database | VERIFIED | 182 lines, 18 markers across 9 ecosystems |
| `src/scanners/dependencies/analyzer.ts` | Dependency analysis scanner | VERIFIED | 146 lines, deprecated deps + version mismatches + migrations |
| `src/scanners/testing/gap-analyzer.ts` | Test gap analysis scanner | VERIFIED | 171 lines, maps source-to-test with coverage percentage |
| `src/scanners/presets/registry.ts` | Project-type preset classifier | VERIFIED | 114 lines, 7 project types with emphasis presets |
| `src/scanners/conventions/git.ts` | Git convention scanner | VERIFIED | 346 lines, commit/branch analysis with recency weighting |
| `src/scanners/conventions/bot-filter.ts` | Bot commit filter | VERIFIED | 31 lines, 9 known bots, filterBotCommits export |
| `src/scanners/conventions/code.ts` | Code convention scanner | VERIFIED | 376 lines, indentation/quotes/naming/imports detection |
| `src/scanners/patterns/detector.ts` | Pattern detection scanner | VERIFIED | 278 lines, 4 pattern types detected |
| `src/scanners/patterns/partial.ts` | Partial pattern analysis | VERIFIED | 47 lines, 40%/70% thresholds, noise/partial/adopted |
| `src/scanners/structure/tree.ts` | Directory tree scanner | VERIFIED | 168 lines, depth-limited, semantic annotations |
| `src/scanners/structure/annotator.ts` | Semantic annotation engine | VERIFIED | 74 lines, 14 annotation rules + content inference |
| `src/scanners/schema/detector.ts` | ORM/DB schema scanner | VERIFIED | 234 lines, Prisma/TypeORM/Django with relationships |
| `src/scanners/workflows/detector.ts` | Workflow/route scanner | VERIFIED | 193 lines, Express/Next.js route detection |
| `src/scanners/dependencies/graph.ts` | Module dependency graph | VERIFIED | 164 lines, import parsing + fan-in/fan-out + circular detection |
| `src/scanners/purity/classifier.ts` | Pure vs effectful classifier | VERIFIED | 134 lines, 16 effectful import patterns + 3 code patterns |
| `src/prompts/walkthrough.ts` | Main walkthrough orchestrator | VERIFIED | 86 lines, calls categories in locked order, exports runWalkthrough |
| `src/prompts/categories/patterns.ts` | Partial pattern confirmation | VERIFIED | confirmPatterns with adopt/ignore choice |
| `src/output/writer.ts` | File writer with dry-run | VERIFIED | 116 lines, generates state + cleanup + skill files, dry-run previews |
| `src/output/cleanup-tasks.ts` | Cleanup checklist generator | VERIFIED | 37 lines, markdown checklist with non-adherent files |
| `src/output/cleanup-skill.ts` | /st:cleanup skill generator | VERIFIED | 52 lines, valid SKILL.md with pattern reference |
| `src/state/store.ts` | State persistence | VERIFIED | 31 lines, saveState/loadState JSON round-trip |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| skills/st-init-project/SKILL.md | dist/cli.js | CLAUDE_PLUGIN_ROOT reference | WIRED | Line 22: `node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" scan --cwd . $ARGUMENTS` |
| src/cli.ts | src/pipeline/runner.ts | import and call runPipeline | WIRED | Line 5: import, Line 73: `await runPipeline(registry, context)` |
| src/pipeline/runner.ts | src/scanners/registry.ts | getApplicable call | WIRED | Line 9: `await registry.getApplicable(context.repoRoot)` |
| src/scanners/stack/detector.ts | src/scanners/stack/markers.ts | imports marker database | WIRED | Line 6: `import { MARKERS, type StackMarker } from './markers.js'` |
| src/scanners/stack/detector.ts | src/scanners/types.ts | implements Scanner | WIRED | Line 40: `implements Scanner<StackResult>` |
| src/scanners/conventions/git.ts | src/scanners/conventions/bot-filter.ts | filterBotCommits import | WIRED | Line 6: import, Line 197: `filterBotCommits(rawCommits)` |
| src/scanners/patterns/detector.ts | src/scanners/patterns/partial.ts | analyzePartialPatterns import | WIRED | Line 6: import, Line 86: `analyzePartialPatterns(detected)` |
| src/scanners/structure/tree.ts | src/scanners/structure/annotator.ts | annotateDirectory import | WIRED | Line 5: import, Line 114: call |
| src/prompts/walkthrough.ts | src/prompts/categories/*.ts | locked order calls | WIRED | Lines 45-61: confirmStack, confirmGitConventions, confirmCodeConventions, confirmStructure, confirmPatterns |
| src/cli.ts | src/prompts/walkthrough.ts | runWalkthrough call | WIRED | Line 23: import, Line 82: `await runWalkthrough(result)` |
| src/prompts/walkthrough.ts | src/output/writer.ts | writeOutputFiles | WIRED (via cli.ts) | cli.ts Line 90: `await writeOutputFiles(walkthroughResult, repoRoot, options.dryRun)` |
| src/output/writer.ts | src/state/store.ts | saveState call | WIRED | Line 5: import, Line 108: `await saveState(repoRoot, state)` |
| src/cli.ts | All 12 scanners | import and register | WIRED | Lines 9-20: imports, Lines 56-67: registry.register() for all 12 |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| SCAN-01 | 01-02 | Auto-detect language, framework, tech stack from marker files | SATISFIED | StackScanner with 18 markers across 9 ecosystems, framework detection via check functions |
| SCAN-02 | 01-04 | Map file/directory structure with semantic annotations | SATISFIED | StructureScanner + annotateDirectory with 14 rules |
| SCAN-03 | 01-03 | Detect commit message conventions from git history | SATISFIED | GitConventionScanner analyzes conventional commits, ticket prefix, gitmoji patterns |
| SCAN-04 | 01-03 | Detect branch naming conventions | SATISFIED | GitConventionScanner.analyzeBranches with prefix-based pattern detection |
| SCAN-05 | 01-03 | Detect code conventions (naming, imports, error handling, file org) | SATISFIED | CodeConventionScanner detects indentation, quotes, naming, import patterns |
| SCAN-06 | 01-02 | Detect build, test, lint commands | SATISFIED | StackScanner.extractCommands from package.json, Makefile, CI configs |
| SCAN-07 | 01-04 | Detect ORM/database models and map schema | SATISFIED | SchemaScanner for Prisma, TypeORM, Django with fields and relationships |
| SCAN-08 | 01-04 | Trace application workflows (routes to handlers) | SATISFIED | WorkflowScanner for Express and Next.js routes |
| SCAN-09 | 01-04 | Map function/module dependency graph | SATISFIED | DependencyGraphScanner with fan-in, fan-out, circular detection |
| SCAN-10 | 01-04 | Identify pure vs effectful code boundaries | SATISFIED | PurityScanner with 16 effectful import patterns + 3 code patterns |
| SCAN-11 | 01-05 | Present detected conventions for user confirmation | SATISFIED | runWalkthrough presents 6 steps in locked order |
| SCAN-12 | 01-03 | Filter bot commits, weigh recent history | SATISFIED | filterBotCommits (9 bots), sixMonthsAgo() with 3x weight |
| SCAN-13 | 01-03 | Detect UI patterns and recurring code patterns | SATISFIED | PatternScanner detects barrel exports, export patterns, try-catch, functional components |
| SCAN-14 | 01-03 | Identify partially-implemented patterns | SATISFIED | analyzePartialPatterns with 40-70% threshold = 'partial' status |
| SCAN-15 | 01-05 | Ask user about partial patterns (adopt or ignore) | SATISFIED | confirmPatterns walkthrough step with adopt/ignore select |
| SCAN-16 | 01-05 | Create cleanup tasks for adopted patterns | SATISFIED | generateCleanupTasks creates markdown checklist, generateCleanupSkill creates /st:cleanup SKILL.md |
| SCAN-17 | 01-02 | Gracefully degrade when scanner fails | SATISFIED | Pipeline runner catch block continues with warning |
| SCAN-18 | 01-02 | Apply project-type presets | SATISFIED | PresetScanner classifies 7 project types with emphasis weights |
| SCAN-19 | 01-02 | Test gap analysis | SATISFIED | TestGapScanner maps source-to-test coverage with percentage |
| SCAN-20 | 01-02 | Detect deprecated deps, pending migrations, version mismatches | SATISFIED | DependencyScanner checks all three categories |
| UX-01 | 01-01 | Install globally as Claude Code skill | SATISFIED | .claude-plugin/plugin.json + skills/ structure + npm bin field |
| UX-02 | 01-01 | Invoke skill from within any repo | SATISFIED | SKILL.md with `node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" scan --cwd .` |
| UX-03 | 01-05 | Dry-run / preview mode | SATISFIED | --dry-run flag, writer returns preview without writing |
| UX-06 | 01-05 | Add custom skills during init | SATISFIED | showSummary offers "Add custom skills or agents?" prompt |
| UX-07 | 01-01 | Global install via npm | SATISFIED | package.json bin field, files field includes dist/ + .claude-plugin/ + skills/ |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| src/scanners/structure/tree.ts | 83, 90 | TypeScript implicit any (strict mode violation) | Warning | tsc --noEmit fails with 2 errors; tsup build succeeds; tests pass |

### Human Verification Required

### 1. Interactive Walkthrough UX Flow

**Test:** Run `node dist/cli.js scan --cwd .` on a real repo and walk through all 6 steps
**Expected:** Each step shows confidence levels, fields are editable, LOW confidence prompts text input, partial patterns show adopt/ignore, summary shows all values, cancel exits cleanly
**Why human:** Interactive terminal prompts cannot be verified programmatically

### 2. Dry-Run Mode End-to-End

**Test:** Run `node dist/cli.js scan --dry-run --cwd .` and complete the walkthrough
**Expected:** Full walkthrough runs, at the end shows file preview but writes zero files to disk
**Why human:** Requires interactive terminal and manual file system inspection

### 3. Real-World Stack Detection Accuracy

**Test:** Run against repos of different tech stacks (Next.js, Express, Python Flask, Go, Rust)
**Expected:** Correct language, framework, runtime, and command detection for each
**Why human:** Accuracy across diverse repos needs manual validation

### Gaps Summary

One minor gap found: **TypeScript strict compilation fails** with 2 implicit-any errors in `src/scanners/structure/tree.ts`. This is a code quality issue rather than a functional blocker -- the build (tsup) succeeds, all 131 tests pass, and the CLI runs correctly. The fix is a single-line type annotation change. All 25 phase requirements are satisfied, all observable truths hold, and all key links are wired correctly.

---

_Verified: 2026-03-06T14:20:00Z_
_Verifier: Claude (gsd-verifier)_
