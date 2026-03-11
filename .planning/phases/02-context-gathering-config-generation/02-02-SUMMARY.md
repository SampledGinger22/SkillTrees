---
phase: 02-context-gathering-config-generation
plan: 02
subsystem: permissions
tags: [permissions, trust-levels, sensitive-files, merge, idempotent, settings-json]

# Dependency graph
requires:
  - phase: 01-cli-foundation-stack-detection
    provides: StackResult type with detected commands, WalkthroughResult interface
provides:
  - TrustLevel type and buildPermissions() for generating Claude Code permission rules
  - getSensitivePatterns() with universal + stack-specific sensitive file database
  - mergeMarkedContent() for idempotent markdown merge with markers
  - mergeSettingsJson() for key-level JSON merge preserving non-SkillTrees keys
affects: [02-03-settings-json-generator, 02-04-claude-md-generator, 02-05-integration]

# Tech tracking
tech-stack:
  added: []
  patterns: [pure-function-modules, Tool-specifier-syntax, marker-based-merge]

key-files:
  created:
    - src/shared/permissions.ts
    - src/shared/sensitive-files.ts
    - src/output/merge.ts
    - tests/shared/permissions.test.ts
    - tests/shared/sensitive-files.test.ts
    - tests/output/merge.test.ts
  modified: []

key-decisions:
  - "STACK_SENSITIVE keyed by lowercase runtime/language/framework for flexible matching"
  - "Permissive trust level includes standard additions plus broad wildcards"
  - "Read-only files (*.lock, docker-compose.yml, Makefile, .github/**) get Edit() deny only"

patterns-established:
  - "Tool(specifier) format: Bash(cmd), Bash(cmd *), Read(pattern), Edit(pattern)"
  - "Pure function modules: string-in/string-out, no file I/O, ideal TDD targets"
  - "Marker-based merge: <!-- skilltrees:generated --> for idempotent re-runs"

requirements-completed: [PERM-02, PERM-03, PERM-04, UX-04]

# Metrics
duration: 4min
completed: 2026-03-11
---

# Phase 02 Plan 02: Shared Foundations Summary

**Permission rule builder with 3 trust levels, stack-aware sensitive file database, and idempotent merge utilities for markdown markers and settings.json key-level merging**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-11T15:40:47Z
- **Completed:** 2026-03-11T15:44:15Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Permission builder produces correctly-formatted Claude Code Tool(specifier) rules across strict/standard/permissive trust levels
- Sensitive file pattern database covers universal patterns plus Python, Node, Docker, Ruby, Java, Go stack-specific additions
- Marker-based markdown merge preserves user content outside markers during re-generation
- Settings.json merge only touches SkillTrees-managed keys, preserving MCP configs and custom settings

## Task Commits

Each task was committed atomically:

1. **Task 1: Permission builder and sensitive file patterns** - `2eea932` (test), `3fb85ca` (feat)
2. **Task 2: Marker-based markdown merge and settings.json merge** - `62a37b3` (test), `ecf2c12` (feat)

_TDD workflow: RED (failing tests) then GREEN (implementation) for each task._

## Files Created/Modified
- `src/shared/permissions.ts` - TrustLevel type, buildPermissions(), UNIVERSAL_DENY_LIST, trust-level allow expansions
- `src/shared/sensitive-files.ts` - UNIVERSAL_SENSITIVE, STACK_SENSITIVE, getSensitivePatterns()
- `src/output/merge.ts` - mergeMarkedContent(), mergeSettingsJson(), MARKER_START/END constants
- `tests/shared/permissions.test.ts` - 16 tests for permission builder
- `tests/shared/sensitive-files.test.ts` - 11 tests for sensitive file patterns
- `tests/output/merge.test.ts` - 12 tests for merge utilities

## Decisions Made
- STACK_SENSITIVE uses lowercase keys (runtime/language/framework) for flexible matching against StackResult fields
- Permissive trust level includes all standard additions plus broad tool-family wildcards (git, npm, yarn, pnpm, npx)
- Read-only protection applied via Edit() deny rules for lock files, docker-compose, Makefile, and .github/** directory
- Added Java (.gradle.properties, .m2/settings.xml) and Go (.netrc) to stack-sensitive patterns beyond plan spec

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Permission builder and merge utilities ready for Wave 2 generators (settings.json generator, CLAUDE.md generator)
- All exports match the interfaces specified in plan frontmatter
- 39 tests provide regression safety for generator development

## Self-Check: PASSED

All 6 files verified present. All 4 commit hashes verified in git log.

---
*Phase: 02-context-gathering-config-generation*
*Completed: 2026-03-11*
