---
phase: 06-integrations-mcp
plan: 02
subsystem: integrations
tags: [mcp, discussion, prompts, mcp-json, connection-test, clack]

# Dependency graph
requires:
  - phase: 06-integrations-mcp
    plan: 01
    provides: IntegrationAnswers, McpServerConfig, detectGitPlatform, getCuratedServerList
provides:
  - askIntegrations interactive discussion category for MCP configuration
  - generateMcpJson .mcp.json file generator with merge support
  - testMcpConnections and runConnectionTestWithRetry connection verification
  - DiscussionResult extended with optional integrations field
  - DiscussionCategory union extended with 'integrations'
affects: [06-03, 06-04, 06-05]

# Tech tracking
tech-stack:
  added: []
  patterns: [discussion category pattern extended for integrations, mcp-json merge-only pattern]

key-files:
  created:
    - src/prompts/discussion/categories/integrations.ts
    - src/output/generators/mcp-json.ts
    - src/output/generators/integrations/connection-test.ts
    - tests/prompts/discussion/categories/integrations.test.ts
    - tests/output/generators/mcp-json.test.ts
    - tests/output/generators/integrations/connection-test.test.ts
  modified:
    - src/prompts/discussion/types.ts
    - src/prompts/discussion/index.ts
    - tests/prompts/discussion/index.test.ts

key-decisions:
  - "Ticketing URL prompted for jira and other types only (not linear/shortcut/github-issues/gitlab-issues which have fixed URLs)"
  - "Additional servers presented as multiselect from curated list with None option rather than free-text"
  - "stdio servers validated via command non-empty check only; full spawn validation deferred to actual usage"

patterns-established:
  - "MCP JSON merge pattern: only add new keys, never overwrite existing mcpServers entries"
  - "Connection test retry pattern: max 2 retries, askRetry callback, never abort scan flow"

requirements-completed: [MCP-03, MCP-04, MCP-05]

# Metrics
duration: 6min
completed: 2026-03-14
---

# Phase 06 Plan 02: Integration Discussion, MCP JSON Generator, and Connection Testing Summary

**Interactive integration prompts with @clack/prompts, .mcp.json generator with merge-safe re-run support, and connection test module with 2-retry logic**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-14T18:18:38Z
- **Completed:** 2026-03-14T18:24:42Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- askIntegrations discussion category following existing @clack/prompts patterns with pre-filled git platform detection
- DiscussionResult and DiscussionCategory extended with integrations support (backward compatible)
- .mcp.json generator with merge-only behavior: existing entries never overwritten on re-run
- Connection test module with per-server HTTP HEAD checks and 2-retry loop that never aborts scan

## Task Commits

Each task was committed atomically:

1. **Task 1: Create integration discussion category and extend DiscussionResult**
   - `dac9c87` (test: add failing tests for integration discussion category)
   - `356345e` (feat: implement integration discussion category with type extensions)
2. **Task 2: Build .mcp.json generator and connection test module**
   - `da2eeb5` (test: add failing tests for mcp-json generator and connection test)
   - `5f78c28` (feat: implement mcp-json generator and connection test module)

_Note: TDD tasks have RED (test) and GREEN (feat) commits._

## Files Created/Modified
- `src/prompts/discussion/categories/integrations.ts` - askIntegrations interactive prompt function
- `src/output/generators/mcp-json.ts` - .mcp.json file generator with merge support
- `src/output/generators/integrations/connection-test.ts` - MCP connection verification with retry logic
- `src/prompts/discussion/types.ts` - Extended DiscussionResult and DiscussionCategory with integrations
- `src/prompts/discussion/index.ts` - runDiscussion includes integrations in fresh and re-run modes
- `tests/prompts/discussion/categories/integrations.test.ts` - 7 tests for askIntegrations
- `tests/output/generators/mcp-json.test.ts` - 7 tests for generateMcpJson
- `tests/output/generators/integrations/connection-test.test.ts` - 9 tests for connection testing
- `tests/prompts/discussion/index.test.ts` - Updated to mock askIntegrations

## Decisions Made
- Ticketing URL prompted only for jira and other types; linear/shortcut/github-issues/gitlab-issues have fixed endpoints
- Additional servers use multiselect from curated list (not free-text) for consistency
- stdio server validation is lightweight (non-empty command check only); spawning deferred to actual usage

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Updated existing index.test.ts to mock askIntegrations**
- **Found during:** Task 1 (GREEN phase verification)
- **Issue:** Existing runDiscussion tests failed because askIntegrations was called but not mocked
- **Fix:** Added askIntegrations mock and mockIntegrations data to index.test.ts
- **Files modified:** tests/prompts/discussion/index.test.ts
- **Verification:** All 12 index tests pass
- **Committed in:** 356345e (Task 1 feat commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary fix to maintain existing test suite compatibility. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- askIntegrations ready for invocation in CLI scan pipeline
- generateMcpJson ready for writer pipeline to produce .mcp.json output
- testMcpConnections ready for post-generation verification step
- All modules export clean interfaces for plans 03-05

## Self-Check: PASSED

All 9 files verified present. All 4 task commits verified in git log.

---
*Phase: 06-integrations-mcp*
*Completed: 2026-03-14*
