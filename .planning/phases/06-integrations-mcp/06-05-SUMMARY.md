---
phase: 06-integrations-mcp
plan: 05
subsystem: integrations
tags: [mcp, wave-parallelism, cli, writer, settings, state, pipeline-wiring]

# Dependency graph
requires:
  - phase: 06-integrations-mcp
    plan: 02
    provides: askIntegrations, generateMcpJson, runConnectionTestWithRetry
  - phase: 06-integrations-mcp
    plan: 03
    provides: generatePrFeedbackAgent, generatePrFeedbackHook
  - phase: 06-integrations-mcp
    plan: 04
    provides: MCP-extended skills/agents, pr-feedback AgentName
provides:
  - Complete integration wiring into CLI scan flow, writer pipeline, settings.json, and state
  - Wave parallelism documentation generator (generateWaveParallelismDocs)
  - Extended PersistedState with mcpServers, integrationAnswers, generatedMcpJson
  - .mcp.json generation in writer pipeline
  - enableAllProjectMcpServers and hooks in settings.json
  - Integration discussion step in CLI scan flow with connection testing
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: [instruction-driven wave parallelism via documentation, writer pipeline MCP generation steps]

key-files:
  created:
    - src/output/generators/wave-parallelism.ts
    - tests/output/generators/wave-parallelism.test.ts
  modified:
    - src/state/types.ts
    - src/output/generators/settings-json.ts
    - src/output/generators/agents/index.ts
    - src/output/writer.ts
    - src/cli.ts

key-decisions:
  - "Wave parallelism is instruction-driven documentation only, no custom task runner (per locked decision)"
  - "Settings.json adds enableAllProjectMcpServers and hooks as separate top-level keys alongside permissions"
  - "PR feedback agent conditionally included via generateAllAgents, not registered in AGENT_GENERATORS"
  - "MCP configured check: gitPlatform !== none OR ticketingSystem !== none OR additionalServers.length > 0"

patterns-established:
  - "Writer pipeline MCP steps: .mcp.json generation at step 15, wave docs at step 16, state at step 17"
  - "Connection test retry in CLI uses @clack/prompts confirm for retry prompt"

requirements-completed: [OPS-01]

# Metrics
duration: 5min
completed: 2026-03-14
---

# Phase 06 Plan 05: CLI, Writer Pipeline, Settings, and State Integration Summary

**Wave parallelism docs generator with dependency graph instructions, plus full wiring of MCP .mcp.json generation, settings.json extensions, connection testing, and state persistence into the CLI scan flow**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-14T18:28:12Z
- **Completed:** 2026-03-14T18:33:11Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Wave parallelism documentation generator producing dependency graph and parallel execution instructions at .claude/docs/parallelism/dependency-graph.md
- Writer pipeline extended with .mcp.json generation (step 15) and wave parallelism docs (step 16)
- Settings.json conditionally includes enableAllProjectMcpServers and hooks config when MCP servers configured
- CLI scan flow includes integration discussion after existing discussion and before permission review
- Connection testing with retry for configured MCP servers in CLI flow
- PersistedState extended with mcpServers, integrationAnswers, generatedMcpJson fields
- PR feedback agent conditionally generated via generateAllAgents when prFeedbackEnabled
- All 763 tests pass across 86 test files

## Task Commits

Each task was committed atomically:

1. **Task 1: Create wave parallelism documentation generator** - `f5dbf8c` (feat, TDD)
2. **Task 2: Wire integration into CLI, writer pipeline, settings generator, and state** - `9cb8d2d` (feat)

_Note: Task 1 used TDD (RED/GREEN in single commit)._

## Files Created/Modified
- `src/output/generators/wave-parallelism.ts` - Wave parallelism docs generator with dependency graph, agent parallelism, rollup summary
- `tests/output/generators/wave-parallelism.test.ts` - 7 tests covering all documentation sections
- `src/state/types.ts` - PersistedState extended with mcpServers, integrationAnswers, generatedMcpJson
- `src/output/generators/settings-json.ts` - Optional mcpConfigured and hookConfig parameters added
- `src/output/generators/agents/index.ts` - PR feedback agent conditionally included in generateAllAgents
- `src/output/writer.ts` - Steps 15-16 for .mcp.json and wave docs; state includes integration fields
- `src/cli.ts` - Integration discussion, connection testing, .mcp.json read for merge support

## Decisions Made
- Wave parallelism uses instruction-driven documentation only (no custom task runner per locked decision); Claude's native agent spawning is referenced directly
- Settings.json gains enableAllProjectMcpServers and hooks as separate top-level keys; backward compatible with existing tests since new params default to false/null
- PR feedback agent included conditionally via existing generateAllAgents flow rather than a separate writer step
- MCP "configured" threshold: any non-none integration selection triggers enableAllProjectMcpServers

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 6 is now complete: all 5 plans executed
- Running `skilltrees scan` includes the full integration setup flow
- All Phase 6 modules are wired end-to-end: types, detection, discussion, MCP JSON, hooks, skills, agents, writer, CLI, state

## Self-Check: PASSED

All 7 created/modified files verified present. Both task commits (f5dbf8c, 9cb8d2d) verified in git log.

---
*Phase: 06-integrations-mcp*
*Completed: 2026-03-14*
