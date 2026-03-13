---
phase: 05-deep-analysis-auto-refresh
plan: 05
subsystem: skills
tags: [skill-generators, map-refresh, knowledgeValidation, skilltrees-refresh]

# Dependency graph
requires:
  - phase: 05-04
    provides: "CLI refresh command and orchestrator integration"
  - phase: 03
    provides: "Skill generator framework with buildSkillFile and knowledgeValidation"
provides:
  - "Skill generators that instruct Claude to refresh maps at task start"
  - "create-pr skill with pre-push map refresh in Submit phase"
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "knowledgeValidation array for task-start instructions"
    - "Submit phase instruction ordering for pre-push hooks"

key-files:
  created: []
  modified:
    - src/output/generators/skills/fix-bug.ts
    - src/output/generators/skills/add-feature.ts
    - src/output/generators/skills/add-integration.ts
    - src/output/generators/skills/spec.ts
    - src/output/generators/skills/create-pr.ts
    - tests/output/generators/skills/fix-bug.test.ts
    - tests/output/generators/skills/add-feature.test.ts
    - tests/output/generators/skills/add-integration.test.ts
    - tests/output/generators/skills/spec.test.ts
    - tests/output/generators/skills/create-pr.test.ts

key-decisions:
  - "Map refresh item appended last in knowledgeValidation so architecture/conventions docs are read first"
  - "Pre-push refresh instruction placed before Push branch to remote in Submit phase"

patterns-established:
  - "knowledgeValidation array items rendered as Before You Begin steps with refresh instructions"

requirements-completed: [HOOK-01]

# Metrics
duration: 3min
completed: 2026-03-13
---

# Phase 5 Plan 5: Skill Generator Map Refresh Hooks Summary

**Map refresh instructions wired into all 5 skill generators via knowledgeValidation and Submit phase instruction**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-13T20:04:55Z
- **Completed:** 2026-03-13T20:08:08Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- Four implementation skills (fix-bug, add-feature, add-integration, spec) now instruct Claude to read .claude/maps/ at task start and run `skilltrees refresh` if stale
- create-pr skill includes both task-start map reading and pre-push refresh instruction in Submit phase
- All 136 skill tests pass with new assertions; gate counts and phase counts unchanged

## Task Commits

Each task was committed atomically:

1. **Task 1: Add task-start refresh to implementation skill generators** - `c443334` (feat)
2. **Task 2: Add pre-push refresh to create-pr skill generator** - `6475a8a` (feat)

_Note: TDD tasks combined test + implementation in single commits for simplicity_

## Files Created/Modified
- `src/output/generators/skills/fix-bug.ts` - Added .claude/maps/ refresh to knowledgeValidation
- `src/output/generators/skills/add-feature.ts` - Added .claude/maps/ refresh to knowledgeValidation
- `src/output/generators/skills/add-integration.ts` - Added .claude/maps/ refresh to knowledgeValidation
- `src/output/generators/skills/spec.ts` - Added .claude/maps/ refresh to knowledgeValidation
- `src/output/generators/skills/create-pr.ts` - Added knowledgeValidation maps + Submit phase refresh instruction
- `tests/output/generators/skills/fix-bug.test.ts` - Added maps refresh assertion tests
- `tests/output/generators/skills/add-feature.test.ts` - Added maps refresh assertion tests
- `tests/output/generators/skills/add-integration.test.ts` - Added maps refresh assertion tests
- `tests/output/generators/skills/spec.test.ts` - Added maps refresh assertion tests
- `tests/output/generators/skills/create-pr.test.ts` - Added pre-push refresh and knowledgeValidation tests

## Decisions Made
- Map refresh item appended last in knowledgeValidation so architecture/conventions docs are read first
- Pre-push refresh instruction placed before "Push branch to remote" in Submit phase instruction array

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 05 complete: all 5 plans executed
- Auto-refresh loop fully wired: CLI + orchestrator (plans 03-04) + skill hooks (plan 05)
- Ready for Phase 06

---
*Phase: 05-deep-analysis-auto-refresh*
*Completed: 2026-03-13*
