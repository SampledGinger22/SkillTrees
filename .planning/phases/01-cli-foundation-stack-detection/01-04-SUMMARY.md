---
phase: 01-cli-foundation-stack-detection
plan: 04
subsystem: scanners
tags: [structure-scanner, schema-detection, workflow-detection, dependency-graph, purity-analysis, prisma, typeorm, django, express, nextjs]

# Dependency graph
requires:
  - phase: 01-01
    provides: "Scanner interface, registry, pipeline runner, shared fs/types utilities"
provides:
  - Structure scanner with semantic directory annotations
  - Schema scanner detecting Prisma, TypeORM, Django models with relationships
  - Workflow scanner finding Express and Next.js routes
  - Dependency graph scanner mapping imports with fan-in/fan-out/circular detection
  - Purity classifier separating pure from effectful modules
affects: [01-05, phase-5-deep-analysis]

# Tech tracking
tech-stack:
  added: []
  patterns: [regex-based detection for Phase 1 speed, content-based inference fallback, detection-level scanning boundary]

key-files:
  created:
    - src/scanners/structure/tree.ts
    - src/scanners/structure/annotator.ts
    - src/scanners/schema/detector.ts
    - src/scanners/workflows/detector.ts
    - src/scanners/dependencies/graph.ts
    - src/scanners/purity/classifier.ts
    - tests/scanners/structure/tree.test.ts
    - tests/scanners/structure/annotator.test.ts
    - tests/scanners/schema/detector.test.ts
    - tests/scanners/workflows/detector.test.ts
    - tests/scanners/dependencies/graph.test.ts
    - tests/scanners/purity/classifier.test.ts
  modified: []

key-decisions:
  - "Django model parser uses matchAll + content slicing instead of single regex for multi-class files"
  - "All scanners at detection level with MEDIUM confidence; deep analysis deferred to Phase 5"
  - "Purity scanner uses import pattern matching (not AST) for effectful module detection"

patterns-established:
  - "Annotator pattern: rule-based name matching with content-based inference fallback"
  - "Import graph: regex parsing of ES import/require with relative path resolution"
  - "Framework detection: package.json dependency scan to determine routing framework type"

requirements-completed: [SCAN-02, SCAN-07, SCAN-08, SCAN-09, SCAN-10]

# Metrics
duration: 7min
completed: 2026-03-06
---

# Phase 1 Plan 4: Structure, Schema, Workflow, Dependency, and Purity Scanners Summary

**Six scanners providing structural codebase understanding: directory annotations, ORM schema detection (Prisma/TypeORM/Django), route mapping (Express/Next.js), import dependency graphs with metrics, and pure/effectful module classification**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-06T19:44:34Z
- **Completed:** 2026-03-06T19:51:46Z
- **Tasks:** 2 (TDD: 4 commits)
- **Files modified:** 12

## Accomplishments
- Structure scanner maps directory trees with 15+ semantic annotation rules and content-based inference for unknown directories
- Schema scanner detects Prisma models (with @relation relationships), TypeORM entities (with @Entity decorator), and Django models (with models.Model inheritance)
- Workflow scanner finds Express routes (app.get/router.post patterns) and Next.js App Router API routes (app/api/**/route.ts)
- Dependency graph scanner maps imports, calculates fan-in/fan-out metrics, and detects circular dependency candidates
- Purity classifier identifies effectful modules by checking for I/O imports (fs, http, database drivers, HTTP clients)

## Task Commits

Each task was committed atomically:

1. **Task 1 RED: Structure scanner tests** - `5b0f40b` (test)
2. **Task 1 GREEN: Structure scanner implementation** - `76d0ca4` (feat)
3. **Task 2 RED: Schema/workflow/dependency/purity tests** - `df22347` (test)
4. **Task 2 GREEN: Schema/workflow/dependency/purity implementation** - `1a6faff` (feat)

## Files Created/Modified
- `src/scanners/structure/annotator.ts` - Semantic annotation engine with 15+ rules and content inference
- `src/scanners/structure/tree.ts` - StructureScanner building directory tree with depth limit (4), ignore patterns, file counts
- `src/scanners/schema/detector.ts` - SchemaScanner detecting Prisma, TypeORM, Django models with relationships
- `src/scanners/workflows/detector.ts` - WorkflowScanner finding Express and Next.js routes
- `src/scanners/dependencies/graph.ts` - DependencyGraphScanner mapping imports with fan-in/fan-out/circular detection
- `src/scanners/purity/classifier.ts` - PurityScanner classifying modules as pure or effectful
- `tests/scanners/structure/annotator.test.ts` - 7 tests for annotation rules and inference
- `tests/scanners/structure/tree.test.ts` - 6 tests for tree building, ignore, depth, file counts
- `tests/scanners/schema/detector.test.ts` - 5 tests for Prisma, TypeORM, Django detection
- `tests/scanners/workflows/detector.test.ts` - 3 tests for Express, Next.js, non-framework repos
- `tests/scanners/dependencies/graph.test.ts` - 4 tests for graph building, fan-in, circular deps
- `tests/scanners/purity/classifier.test.ts` - 3 tests for effectful and pure classification

## Decisions Made
- Django model parser uses `matchAll` + content slicing approach instead of a single regex, since the greedy regex body capture failed on multi-class files
- All scanners set confidence to MEDIUM (detection-level, not deep analysis) per Phase 5 boundary
- Purity scanner checks both import patterns and in-code usage (process.exit, process.env, fetch) for comprehensive effectful detection

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Django multi-class parser regex**
- **Found during:** Task 2 (GREEN phase)
- **Issue:** Greedy regex `((?:\s+.+\n?)*)` consumed entire file content, preventing second class match
- **Fix:** Switched to `matchAll` to find all class definition positions, then slice content between them
- **Files modified:** src/scanners/schema/detector.ts
- **Verification:** Django test with User and Post models now passes
- **Committed in:** `1a6faff` (part of Task 2 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 bug fix)
**Impact on plan:** Bug fix necessary for correct Django model parsing. No scope creep.

## Issues Encountered
None beyond the auto-fixed Django parser bug.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All 6 scanners ready for registration in the pipeline
- Structure scanner provides foundation for Phase 5 deep analysis
- Schema/workflow/dependency scanners ready for deeper analysis in Phase 5
- Purity classification available for code quality reporting

## Self-Check: PASSED

All 12 files verified present. All 4 commits verified in git log.

---
*Phase: 01-cli-foundation-stack-detection*
*Completed: 2026-03-06*
