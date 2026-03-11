---
phase: 03-skill-generation
plan: 05
subsystem: skills
tags: [merge-markers, skill-files, best-practices, writer-pipeline, re-run-safety]

requires:
  - phase: 03-skill-generation
    provides: generateSelectedSkills, generateBestPractices, writer pipeline steps 8-9
  - phase: 02-context-gathering-config-generation
    provides: mergeMarkedContent, MARKER_START, MARKER_END, writeOutputFiles
provides:
  - Skill files wrapped in merge markers on fresh write
  - Existing skill files merged via mergeMarkedContent on re-run
  - Best practices files wrapped in merge markers on fresh write
  - CLI reads existing skill/bp files from disk in merge mode
  - existingFiles type extended with skillFiles map
affects: [04-deep-analysis, 05-agents]

tech-stack:
  added: []
  patterns: [marker-wrapped skill files, skill file merge on re-run]

key-files:
  created:
    - tests/output/writer-merge-skills.test.ts
  modified:
    - src/output/writer.ts
    - src/cli.ts

key-decisions:
  - "Pass raw sf.content to mergeMarkedContent (it handles marker wrapping internally); only pre-wrap for fresh writes"
  - "Shared skillFiles map serves both skill files and best-practices files (both use path-based lookup)"

patterns-established:
  - "Marker wrapping pattern: fresh write uses MARKER_START/END wrapper; re-run uses mergeMarkedContent"

requirements-completed: [SKIL-01, SKIL-02, SKIL-03, SKIL-04, SKIL-05, SKIL-06, SKIL-07, SKIL-08, SKIL-09, SKIL-10, METH-01, METH-05, METH-06, METH-07]

duration: 2min
completed: 2026-03-11
---

# Phase 03 Plan 05: Skill File Merge Marker Wrapping Summary

**Skill and best-practices files wrapped in merge markers so re-runs preserve user edits outside generated sections**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-11T21:56:55Z
- **Completed:** 2026-03-11T21:59:10Z
- **Tasks:** 1 (TDD: RED + GREEN)
- **Files modified:** 3

## Accomplishments
- Skill files (SKILL.md, RUNBOOK.md) now wrapped in `<!-- skilltrees:generated -->` markers on fresh write
- Existing skill files merged via mergeMarkedContent on re-run, preserving user-edited content outside markers
- Best practices files receive identical marker wrapping and merge behavior
- CLI reads existing skill/bp files from disk when merge mode selected on re-run
- 5 new tests covering all merge scenarios; full suite at 415 tests, 50 files, zero regressions

## Task Commits

Each task was committed atomically:

1. **Task 1: Add merge marker wrapping to skill and best-practices file writing (TDD)**
   - `2797d51` (test: RED - failing tests for skill/bp merge marker wrapping)
   - `c4ba3c6` (feat: GREEN - wrap skill and best-practices files in merge markers)

_TDD task has RED/GREEN commits._

## Files Created/Modified
- `tests/output/writer-merge-skills.test.ts` - 5 tests for skill/bp merge marker wrapping and preservation
- `src/output/writer.ts` - Steps 8 and 9 wrap content in markers; merge with existing on re-run
- `src/cli.ts` - Reads existing skill/bp files from disk in merge mode; passes skillFiles map

## Decisions Made
- Pass raw `sf.content` to `mergeMarkedContent` (it handles marker wrapping internally); only pre-wrap with markers for the fresh-write case
- Shared `skillFiles` map in `existingFiles` serves both skill files and best-practices files via path-based lookup

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 3 gap closure complete: all skill/bp files now safe for re-runs
- 415 tests passing across 50 test files
- Writer pipeline fully supports marker-based merge for CLAUDE.md, skill files, and best practices
- Ready for Phase 4 deep analysis additions

## Self-Check: PASSED

- All 3 files exist on disk (verified below)
- Both task commits (2797d51, c4ba3c6) found in git log
- Full test suite: 415 tests, 50 files, all passing

---
*Phase: 03-skill-generation*
*Completed: 2026-03-11*
