---
phase: 04-agent-generation
plan: 04
subsystem: agents
tags: [agent-generation, registry, guide, writer-pipeline, merge-markers, state-tracking]

# Dependency graph
requires:
  - phase: 04-agent-generation
    plan: 01
    provides: "AgentDefinition, buildAgentFile, MODEL_TIER_MAP, AGENT_TOOLS, generateReviewSettings"
  - phase: 04-agent-generation
    plan: 02
    provides: "generateEngineerAgent, generateSecurityAgent, generatePrReviewerAgent, generateAdversarialAgent"
  - phase: 04-agent-generation
    plan: 03
    provides: "generateTesterAgent, generateQaAgent, generateTpmAgent, generateSupportAgent"
provides:
  - "AGENT_GENERATORS registry mapping all 8 agent names to generators"
  - "generateAllAgents function producing 10 files (8 agents + GUIDE.md + review-settings.json)"
  - "generateGuide function producing .claude/agents/GUIDE.md"
  - "Writer pipeline step 10: agent file generation with merge marker support"
  - "PersistedState.generatedAgents field for state tracking"
  - "CLI re-run support reading existing agent files for merge"
affects: [05-deep-analysis]

# Tech tracking
tech-stack:
  added: []
  patterns: ["agent registry pattern mirroring SKILL_GENERATORS", "unconditional generation in writer pipeline", "agent file merge via merge markers"]

key-files:
  created:
    - "src/output/generators/agents/index.ts"
    - "src/output/generators/agents/guide.ts"
    - "tests/output/generators/agents/guide.test.ts"
    - "tests/output/generators/agents/integration.test.ts"
  modified:
    - "src/output/writer.ts"
    - "src/state/types.ts"
    - "src/cli.ts"

key-decisions:
  - "Agent generation runs unconditionally in writer pipeline (no selection UX)"
  - "Agent files wrapped in merge markers for idempotent re-runs"
  - "AGENT_GENERATORS registry mirrors SKILL_GENERATORS pattern for consistency"

patterns-established:
  - "Agent registry: Record<AgentName, AgentGenerator> with generateAllAgents dispatch"
  - "Unconditional generation: agents always generated unlike skills which use selectedSkills"
  - "Agent merge on re-run: CLI reads generatedAgents from state, passes as existingFiles.agentFiles"

requirements-completed: [AGNT-09, AGNT-10]

# Metrics
duration: 4min
completed: 2026-03-12
---

# Phase 04 Plan 04: Agent Registry, GUIDE.md, and Writer Integration Summary

**AGENT_GENERATORS registry wiring all 8 agents, GUIDE.md with hierarchy/tiers/workflow overview, writer pipeline step 10 with merge markers, and CLI re-run support**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-12T17:54:36Z
- **Completed:** 2026-03-12T17:58:19Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- AGENT_GENERATORS registry mapping all 8 agent names to their generators, with generateAllAgents producing exactly 10 files
- GUIDE.md generator with 7 sections: team overview, agent table, hierarchy, model tiers, overrides, cross-agent workflow, review settings
- Writer pipeline integration as step 10 with merge marker wrapping for idempotent re-runs
- PersistedState.generatedAgents tracking and CLI re-run detection reading existing agent files
- 19 new tests (11 guide, 8 integration), 546 total suite tests passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Agent registry, GUIDE.md generator, and integration test**
   - `4654c98` (test) - Failing tests for guide and integration
   - `b3c810d` (feat) - Implementation of index.ts and guide.ts
2. **Task 2: Writer pipeline integration, state extension, and CLI wiring**
   - `f9de77a` (feat) - Writer step 10, state type, CLI merge support

_Note: TDD tasks have RED (test) then GREEN (feat) commits._

## Files Created/Modified
- `src/output/generators/agents/index.ts` - AGENT_GENERATORS registry and generateAllAgents function
- `src/output/generators/agents/guide.ts` - generateGuide producing .claude/agents/GUIDE.md with team overview
- `src/output/writer.ts` - Step 10 agent generation with merge markers, generatedAgents in state
- `src/state/types.ts` - Added generatedAgents optional field to PersistedState
- `src/cli.ts` - Re-run detection reads existing agent files for merge support
- `tests/output/generators/agents/guide.test.ts` - 11 tests for GUIDE.md content sections
- `tests/output/generators/agents/integration.test.ts` - 8 tests for registry and generateAllAgents

## Decisions Made
- Agent generation runs unconditionally (no selection UX) -- all 8 agents always generated per user decision from phase planning
- Agent files wrapped in merge markers following same pattern as skill files for idempotent re-runs
- AGENT_GENERATORS registry mirrors SKILL_GENERATORS pattern (Record<Name, Generator>) for codebase consistency

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Complete agent generation pipeline operational: scan -> walkthrough -> discussion -> skills -> agents -> state
- All 10 agent output files (8 agents + GUIDE.md + review-settings.json) generated on every CLI run
- Phase 04 fully complete; Phase 05 (deep analysis) can proceed
- 546 tests passing across all phases with zero regressions

---
*Phase: 04-agent-generation*
*Completed: 2026-03-12*
