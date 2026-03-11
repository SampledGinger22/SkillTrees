---
phase: 03-skill-generation
plan: 02
subsystem: skills
tags: [skill-generation, fix-bug, add-feature, add-integration, spec, mutation-testing, tdd]

requires:
  - phase: 03-skill-generation
    provides: SkillDefinition, buildSkillFile, buildRunbook, projectReferences, structuralStrategyLines, SKILL_GENERATORS registry, test fixtures
provides:
  - generateFixBugSkill function (5 phases, 2 gates)
  - generateAddFeatureSkill function (5 phases, 2 gates)
  - generateAddIntegrationSkill function (5 phases, 3 gates)
  - generateSpecSkill function (4 phases, 1 gate)
  - SKILL_GENERATORS registry fully wired with all 8 real generators
affects: [03-03-PLAN, 03-04-PLAN]

tech-stack:
  added: []
  patterns: [mutation testing tool selection by language, skill-specific phase/gate structure]

key-files:
  created:
    - src/output/generators/skills/fix-bug.ts
    - src/output/generators/skills/add-feature.ts
    - src/output/generators/skills/add-integration.ts
    - src/output/generators/skills/spec.ts
    - tests/output/generators/skills/fix-bug.test.ts
    - tests/output/generators/skills/add-feature.test.ts
    - tests/output/generators/skills/add-integration.test.ts
    - tests/output/generators/skills/spec.test.ts
  modified:
    - src/output/generators/skills/index.ts
    - tests/output/generators/skills/shared.test.ts

key-decisions:
  - "Mutation testing tool selected by language: Stryker for TS/JS, mutmut for Python, pitest for Java/Kotlin, generic fallback"
  - "add-integration gets 3 gates (highest risk) covering contract, implementation, and hardening"
  - "spec skill directly addresses METH-01 with behavioral spec covering inputs/outputs/edge cases/failure modes"
  - "All skill generators share mutationTestingTool helper pattern for consistent tool recommendation"

patterns-established:
  - "Language-aware mutation testing tool selection per skill"
  - "Skill generator: define SkillDefinition data, call buildSkillFile/buildRunbook, return 2-element GeneratedFile array"

requirements-completed: [SKIL-01, SKIL-02, SKIL-03, SKIL-07, SKIL-10, METH-01, METH-07]

duration: 6min
completed: 2026-03-11
---

# Phase 03 Plan 02: Implementation Skill Generators Summary

**4 core development workflow skill generators (fix-bug, add-feature, add-integration, spec) with language-aware mutation testing, project-specific reference injection, and 8-gate total across all skills**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-11T20:40:33Z
- **Completed:** 2026-03-11T20:47:00Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- fix-bug skill: 5 phases (Understand/Plan/Implement/Verify/Deliver) with 2 gates, mutation testing in Verify phase
- add-feature skill: 5 phases (Spec/Design/Implement/Verify/Deliver) with 2 gates, behavioral spec in Spec phase
- add-integration skill: 5 phases (Discover/Contract/Implement/Harden/Deliver) with 3 gates, error handling and circuit breaker coverage
- spec skill: 4 phases (Understand/Define/Review/Finalize) with 1 gate, addresses METH-01 (spec crystallization)
- All skills inject project-specific test command, lint command, naming conventions, and structural strategy patterns
- SKILL_GENERATORS registry fully wired with all 8 real generators (no more placeholders)
- 44 new tests across 4 test files, 116 total tests in skills directory all passing

## Task Commits

Each task was committed atomically:

1. **Task 1: /fix-bug and /add-feature skill generators**
   - `408f894` (test: RED - failing tests for fix-bug and add-feature)
   - `cf041c5` (feat: GREEN - implement fix-bug and add-feature skill generators)
2. **Task 2: /add-integration and /spec skill generators**
   - `4554345` (test: RED - failing tests for add-integration and spec)
   - `9182221` (feat: GREEN - implement add-integration and spec skill generators)
   - `0cb5003` (chore: wire all 8 skill generators into registry)

_TDD tasks have RED/GREEN commits._

## Files Created/Modified
- `src/output/generators/skills/fix-bug.ts` - Bug-fix skill generator with 5 phases, 2 gates, mutation testing
- `src/output/generators/skills/add-feature.ts` - Feature implementation skill with 5 phases, 2 gates, spec-first approach
- `src/output/generators/skills/add-integration.ts` - Integration skill with 5 phases, 3 gates, hardening phase
- `src/output/generators/skills/spec.ts` - Behavioral spec skill with 4 phases, 1 gate, METH-01 compliance
- `src/output/generators/skills/index.ts` - Registry updated with all 8 real generator imports
- `tests/output/generators/skills/fix-bug.test.ts` - 13 tests for fix-bug generator
- `tests/output/generators/skills/add-feature.test.ts` - 11 tests for add-feature generator
- `tests/output/generators/skills/add-integration.test.ts` - 10 tests for add-integration generator
- `tests/output/generators/skills/spec.test.ts` - 10 tests for spec generator
- `tests/output/generators/skills/shared.test.ts` - Updated placeholder test to verify all generators produce output

## Decisions Made
- Mutation testing tool selected by language: Stryker for TypeScript/JavaScript, mutmut for Python, pitest for Java/Kotlin, generic fallback for other languages
- add-integration gets highest gate count (3) reflecting its risk level: contract review, implementation review, hardening review
- spec skill focuses on behavioral specification with explicit coverage of inputs, outputs, edge cases, and failure modes per METH-01
- fix-bug and add-feature share the same mutationTestingTool helper function for consistent language-based tool recommendation

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Updated shared test for non-placeholder generators**
- **Found during:** Task 1
- **Issue:** Existing shared.test.ts had "placeholder generators return empty arrays" test that checked ALL generators return [] -- broke when real generators were wired in
- **Fix:** Updated test to only check remaining placeholder generators, then updated again to verify all generators produce output
- **Files modified:** tests/output/generators/skills/shared.test.ts
- **Verification:** All 116 tests pass
- **Committed in:** cf041c5 and 0cb5003

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Necessary update to existing test. No scope creep.

## Issues Encountered
- index.ts was being modified by a parallel plan executor (03-03), requiring multiple re-applications of import/registry changes. Final state includes all 8 generators properly wired.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All 4 implementation-focused skills complete and tested
- Combined with plan 03-03 (process/operations skills), all 8 skill generators are implemented
- Plan 03-04 can build on the complete registry for best-practices generation and writer integration
- 116 tests passing across 9 skill test files

## Self-Check: PASSED

- All 8 created files exist on disk
- All 5 task commits (408f894, cf041c5, 4554345, 9182221, 0cb5003) found in git log
- Full skill test suite: 116 tests, 9 files, all passing

---
*Phase: 03-skill-generation*
*Completed: 2026-03-11*
