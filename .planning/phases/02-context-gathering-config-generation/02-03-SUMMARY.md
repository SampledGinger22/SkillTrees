---
phase: 02-context-gathering-config-generation
plan: 03
subsystem: output-generators
tags: [claude-md, reference-docs, scoped-rules, line-budgets, file-pointers, markdown-generation]

# Dependency graph
requires:
  - phase: 01-cli-foundation-stack-detection
    provides: WalkthroughResult, StackResult, GitConventionResult, CodeConventionResult, StructureResult
  - phase: 02-context-gathering-config-generation
    provides: DiscussionResult types, MARKER_START/MARKER_END merge utilities
provides:
  - generateClaudeMd() producing rules-first CLAUDE.md under 200 lines with section budgets
  - generateReferenceDocs() producing .claude/docs/ files with file:line pointers
  - generateScopedRules() producing .claude/rules/ per-directory constraint files
affects: [02-04, 02-05, output-writer-integration]

# Tech tracking
tech-stack:
  added: []
  patterns: [section-budget-redistribution, file-line-pointer-references, annotation-driven-rule-generation]

key-files:
  created:
    - src/output/generators/claude-md.ts
    - src/output/generators/reference-docs.ts
    - src/output/generators/scoped-rules.ts
    - tests/output/generators/claude-md.test.ts
    - tests/output/generators/reference-docs.test.ts
    - tests/output/generators/scoped-rules.test.ts
  modified: []

key-decisions:
  - "Section budgets with redistribution: fixed max per section, surplus from under-budget sections redistributed proportionally to over-budget sections"
  - "Git conventions rendered as ENFORCED rules with ALWAYS prefix to ensure Claude treats them as hard requirements"
  - "Reference docs use annotation-driven architecture: directory annotations from structure scan drive which docs and rules get generated"

patterns-established:
  - "Section budget pattern: SectionBudget interface with name/maxLines/generate, then redistribution pass"
  - "Annotation-to-rule mapping: RULE_GENERATORS keyed by DirectoryAnnotation purpose strings"
  - "Pointer format: 'see path/ for implementation details' instead of copying code content"

requirements-completed: [CLMD-01, CLMD-02, CLMD-03, CLMD-04, CLMD-05, DISC-07]

# Metrics
duration: 6min
completed: 2026-03-11
---

# Phase 02 Plan 03: Output Generators Summary

**CLAUDE.md generator with section-budget redistribution under 200 lines, reference docs with file:line pointers organized by topic, and scoped per-directory rule files driven by structure annotations**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-11T15:48:22Z
- **Completed:** 2026-03-11T15:54:14Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- CLAUDE.md generator with 8 rules-first sections (header, workflow, commands, conventions, constraints, structure, knowledge, references) staying under 200 lines via budget redistribution
- Reference docs generator producing architecture, conventions, and compliance files using file:line pointer format with no content copying
- Scoped rules generator deriving per-directory constraint files from structure annotations (API, services, models, components, tests, utils, DB, config)
- 30 tests across 3 test files, all passing

## Task Commits

Each task was committed atomically (TDD: test then feat):

1. **Task 1: CLAUDE.md generator with section budgets**
   - `0e4c26e` (test) - Failing tests for CLAUDE.md generator (16 tests)
   - `de15c53` (feat) - Implement generator with section budgets and redistribution
2. **Task 2: Reference docs and scoped rules generators**
   - `7a80487` (test) - Failing tests for reference docs and scoped rules (14 tests)
   - `425db02` (feat) - Implement both generators with pointer format and annotation mapping

## Files Created/Modified
- `src/output/generators/claude-md.ts` - CLAUDE.md generator with SectionBudget interface and redistribution logic
- `src/output/generators/reference-docs.ts` - .claude/docs/ generator for architecture, conventions, compliance topics
- `src/output/generators/scoped-rules.ts` - .claude/rules/ generator with annotation-driven rule mapping
- `tests/output/generators/claude-md.test.ts` - 16 tests for line budget, markers, enforced conventions, all sections
- `tests/output/generators/reference-docs.test.ts` - 7 tests for pointer format, topic organization, empty filtering
- `tests/output/generators/scoped-rules.test.ts` - 7 tests for concise rules, correct paths, no placeholders

## Decisions Made
- Section budgets with redistribution: each of 8 sections gets a fixed max (5-35 lines), surplus from under-budget sections redistributed proportionally to over-budget ones, hard cap at 195 content lines
- Git conventions rendered as ENFORCED rules with "ALWAYS" prefix so Claude treats them as hard requirements, not suggestions
- Reference docs use annotation-driven architecture: DirectoryAnnotation purpose strings from the structure scan drive which architecture docs get created
- Scoped rule generators keyed by annotation purpose (e.g., "API routes/endpoints" -> API rules), so only directories with detected conventions get rules

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All 3 generators ready for consumption by plan 02-05 (integration/wiring)
- Exports match plan interfaces: generateClaudeMd, generateReferenceDocs, generateScopedRules
- 30 tests provide regression safety for integration work

## Self-Check: PASSED

All 6 created files verified present. All 4 commit hashes verified in git log.

---
*Phase: 02-context-gathering-config-generation*
*Completed: 2026-03-11*
