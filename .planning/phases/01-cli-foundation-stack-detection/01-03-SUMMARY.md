---
phase: 01-cli-foundation-stack-detection
plan: 03
subsystem: scanners
tags: [git-conventions, code-conventions, pattern-detection, partial-patterns, bot-filter, editorconfig]

# Dependency graph
requires:
  - phase: 01-01
    provides: Scanner interface, registry, pipeline runner, shared utilities (fs, git, types)
provides:
  - Git convention detection scanner (commit format, branch naming, config files)
  - Bot commit filtering utility
  - Code convention detection scanner (indentation, quotes, naming, imports)
  - Recurring pattern detection scanner (barrel exports, named exports, try-catch, components)
  - Partial pattern analysis with 40%/70% threshold classification
affects: [01-05, confirmation-walkthrough, cleanup-workflow]

# Tech tracking
tech-stack:
  added: []
  patterns: [recency-weighted analysis, sample-based scanning, config-file-first detection, partial pattern thresholds]

key-files:
  created:
    - src/scanners/conventions/git.ts
    - src/scanners/conventions/bot-filter.ts
    - src/scanners/conventions/code.ts
    - src/scanners/patterns/detector.ts
    - src/scanners/patterns/partial.ts
    - tests/scanners/conventions/git.test.ts
    - tests/scanners/conventions/code.test.ts
    - tests/scanners/patterns/detector.test.ts
    - tests/scanners/patterns/partial.test.ts
  modified: []

key-decisions:
  - "Config files checked first (.commitlintrc, .editorconfig, etc.) and override scan results with HIGH confidence"
  - "Recency weighting: commits within 6 months get 3x weight, older get 1x weight"
  - "Partial pattern thresholds: <40% noise, 40-70% partial (flagged), >70% adopted (auto-adopt but still confirm)"
  - "Code convention scanner samples max 50 files; pattern detector samples max 100 files"

patterns-established:
  - "Config-file-first detection: check config files before scanning source code"
  - "Sample-based analysis: limit file reads for performance on large repos"
  - "Weighted scoring: recency weighting for temporal relevance in git analysis"
  - "Three-tier classification: noise/partial/adopted with file-level tracking"

requirements-completed: [SCAN-03, SCAN-04, SCAN-05, SCAN-12, SCAN-13, SCAN-14]

# Metrics
duration: 8min
completed: 2026-03-06
---

# Phase 1 Plan 3: Convention & Pattern Scanners Summary

**Git convention detection with bot filtering and recency weighting, code convention detection from sampled files with editorconfig support, and pattern detection with 40%/70% partial adoption thresholds**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-06T19:44:38Z
- **Completed:** 2026-03-06T19:52:58Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- Git convention scanner detects commit patterns (conventional, ticket-prefix, gitmoji, freeform) with bot filtering and recency weighting
- Code convention scanner detects indentation, quotes, naming style, and import patterns from sampled files
- Pattern detector identifies barrel exports, named vs default exports, try-catch, and functional component patterns
- Partial pattern analysis classifies adoption rates with file-level tracking for cleanup workflows

## Task Commits

Each task was committed atomically:

1. **Task 1 RED: Git scanner failing tests** - `6e71ff6` (test)
2. **Task 1 GREEN: Git convention scanner implementation** - `68d4017` (feat)
3. **Task 2 RED: Code/pattern scanner failing tests** - `29475c3` (test)
4. **Task 2 GREEN: Code convention, pattern detector, partial analysis** - `7f29d4b` (feat)

## Files Created/Modified
- `src/scanners/conventions/bot-filter.ts` - Bot commit filtering with KNOWN_BOTS (9 patterns) and GitCommit type
- `src/scanners/conventions/git.ts` - Git convention scanner: commit format, branch naming, config file detection
- `src/scanners/conventions/code.ts` - Code convention scanner: indentation, quotes, naming, imports from sampled files
- `src/scanners/patterns/partial.ts` - analyzePartialPatterns with noise/partial/adopted classification
- `src/scanners/patterns/detector.ts` - Pattern scanner detecting barrel exports, export styles, try-catch, components
- `tests/scanners/conventions/git.test.ts` - 14 tests for git convention detection
- `tests/scanners/conventions/code.test.ts` - 11 tests for code convention detection
- `tests/scanners/patterns/partial.test.ts` - 6 tests for partial pattern analysis
- `tests/scanners/patterns/detector.test.ts` - 5 tests for pattern detection

## Decisions Made
- Config files are checked first and override scan results with HIGH confidence (e.g., .commitlintrc overrides commit history analysis)
- Recency weighting uses 6-month cutoff with 3x multiplier for recent commits
- Partial pattern thresholds match the locked decision: <40% noise, 40-70% partial, >70% adopted
- Code convention scanner samples max 50 files; pattern detector samples max 100 files for performance

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All convention scanners ready for registration in the scanner registry
- Pattern detection ready to feed into the confirmation walkthrough (step 5: partial patterns)
- Partial pattern results structured with adherent/non-adherent file lists for cleanup workflow
- Bot filter and recency weighting ensure convention detection reflects actual team practices

## Self-Check: PASSED

All 9 files verified present. All 4 commits verified in git log.

---
*Phase: 01-cli-foundation-stack-detection*
*Completed: 2026-03-06*
