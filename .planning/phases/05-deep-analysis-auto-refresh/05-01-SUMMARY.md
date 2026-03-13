---
phase: 05-deep-analysis-auto-refresh
plan: 01
subsystem: scanners
tags: [schema, workflow, dependency, purity, frontmatter, deep-analysis]

requires:
  - phase: 01-project-scanning
    provides: "Base scanner implementations (schema, workflow, dependency, purity)"
provides:
  - "Deepened SchemaModel with indexes, constraints, cascade, nullable, unique, defaultValue"
  - "Deepened RouteInfo with middleware, hasAuth, hasValidation"
  - "Deepened DependencyGraphResult with transitiveConsumers, testCoverage"
  - "Deepened ModuleClassification with effectCategories, boundaryCrossings"
  - "Shared buildMapFrontmatter utility for map generators"
affects: [05-03-map-generators, 05-04-refresh-triggers]

tech-stack:
  added: []
  patterns: ["Optional deep fields for backward-compatible scanner enrichment", "Effect categorization via import pattern matching", "Balanced parenthesis parsing for Prisma @default()"]

key-files:
  created:
    - src/maps/frontmatter.ts
    - tests/maps/frontmatter.test.ts
  modified:
    - src/scanners/schema/detector.ts
    - src/scanners/workflows/detector.ts
    - src/scanners/dependencies/graph.ts
    - src/scanners/purity/classifier.ts
    - tests/scanners/schema/detector.test.ts
    - tests/scanners/workflows/detector.test.ts
    - tests/scanners/dependencies/graph.test.ts
    - tests/scanners/purity/classifier.test.ts

key-decisions:
  - "All deep fields use ? optional suffix for zero breaking changes to existing consumers"
  - "Prisma @default() uses balanced-paren parser to handle nested values like autoincrement()"
  - "Effect categories: io, network, database, state-mutation mapped from EFFECTFUL_IMPORTS patterns"
  - "Transitive consumers computed 2 levels deep from importedBy reverse map"
  - "Test coverage uses basename matching (same as TestGapScanner pattern)"

patterns-established:
  - "Optional deep fields: extend interfaces with ? suffix, populate when data available"
  - "Effect categorization: each EFFECTFUL_IMPORTS entry carries a category tag"
  - "Map frontmatter: buildMapFrontmatter(domain, triggeredBy, scannerVersion) produces YAML block"

requirements-completed: [DEEP-01, DEEP-02, DEEP-03, DEEP-04, DEEP-05]

duration: 7min
completed: 2026-03-13
---

# Phase 05 Plan 01: Deep Scanner Fields and Frontmatter Builder Summary

**Four scanners enriched with optional deep analysis fields (indexes, middleware, transitive deps, effect categories) plus shared YAML frontmatter builder for map generators**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-13T19:34:49Z
- **Completed:** 2026-03-13T19:41:54Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- Extended all four Phase 1 scanner interfaces with optional deep fields maintaining full backward compatibility
- Schema scanner now extracts nullable, unique, defaultValue, indexes, cascade rules from Prisma/TypeORM/Django
- Workflow scanner captures Express middleware arrays with auth/validation pattern detection
- Dependency graph computes transitive consumers (2 levels) and test coverage mapping
- Purity scanner categorizes effects (io, network, database, state-mutation) and detects boundary crossings
- Created shared buildMapFrontmatter utility producing valid YAML frontmatter blocks

## Task Commits

Each task was committed atomically:

1. **Task 1: Deepen scanner result types and parsing logic**
   - `a3b59a9` (test) - failing tests for deep scanner fields
   - `b77d555` (feat) - implement deep fields in all four scanners
2. **Task 2: Create shared map frontmatter builder**
   - `841d452` (test) - failing tests for frontmatter builder
   - `e85d88f` (feat) - implement buildMapFrontmatter

## Files Created/Modified
- `src/scanners/schema/detector.ts` - Added SchemaField, SchemaIndex, SchemaConstraint, SchemaValidator interfaces; deep Prisma/TypeORM/Django parsing
- `src/scanners/workflows/detector.ts` - Added middleware[], hasAuth, hasValidation to RouteInfo; Express middleware detection
- `src/scanners/dependencies/graph.ts` - Added transitiveConsumers and testCoverage computation
- `src/scanners/purity/classifier.ts` - Added EffectCategory type, effectCategories, boundaryCrossings, boundaries
- `src/maps/frontmatter.ts` - New file: MapFrontmatter interface and buildMapFrontmatter function
- `tests/scanners/schema/detector.test.ts` - 3 new tests for deep Prisma/TypeORM/Django fields
- `tests/scanners/workflows/detector.test.ts` - 1 new test for middleware/auth/validation detection
- `tests/scanners/dependencies/graph.test.ts` - 2 new tests for transitive consumers and test coverage
- `tests/scanners/purity/classifier.test.ts` - 2 new tests for effect categories and boundary crossings
- `tests/maps/frontmatter.test.ts` - New file: 6 tests for frontmatter builder

## Decisions Made
- All deep fields use `?` optional suffix for zero breaking changes to existing consumers
- Prisma `@default()` uses balanced-parenthesis parser to handle nested values like `autoincrement()`
- Effect categories (io, network, database, state-mutation) mapped from EFFECTFUL_IMPORTS patterns
- Transitive consumers computed 2 levels deep from importedBy reverse map
- Test coverage uses basename matching consistent with TestGapScanner pattern
- Map frontmatter domain field left unquoted (known safe values); string fields double-quoted

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed @default() regex for nested parentheses**
- **Found during:** Task 1 (Schema deep fields)
- **Issue:** Simple regex `@default\(([^)]+)\)` truncated `autoincrement()` to `autoincrement(`
- **Fix:** Replaced with balanced-parenthesis counting parser
- **Files modified:** src/scanners/schema/detector.ts
- **Verification:** Test for `autoincrement()` default value passes
- **Committed in:** b77d555 (part of task commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Minor regex fix necessary for correctness. No scope creep.

## Issues Encountered
- Pre-existing TypeScript compilation error in `src/output/generators/skills/shared.ts` (unrelated to this plan's changes). Verified by checking baseline before changes.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All four scanner interfaces extended with deep fields ready for Plan 03 map generators to consume
- buildMapFrontmatter utility ready for all map generators to use as shared frontmatter block
- Zero breaking changes verified: all 116 scanner tests pass

## Self-Check: PASSED

All 6 key files verified present. All 4 commit hashes verified in git log.

---
*Phase: 05-deep-analysis-auto-refresh*
*Completed: 2026-03-13*
