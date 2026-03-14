---
phase: 06-integrations-mcp
plan: 03
subsystem: agents
tags: [pr-feedback, hooks, claude-code, postToolUse, agent-type-hook]

# Dependency graph
requires:
  - phase: 04-agent-generation
    provides: agent generator patterns (shared.ts, tools.ts, line-builder)
provides:
  - PR feedback agent config generator (generatePrFeedbackAgent)
  - Claude Code hook config generator (generatePrFeedbackHook)
affects: [06-integrations-mcp, writer-pipeline, settings-json]

# Tech tracking
tech-stack:
  added: []
  patterns: [standalone agent generator outside AGENT_GENERATORS registry, hook config as typed object factory]

key-files:
  created:
    - src/output/generators/agents/pr-feedback.ts
    - src/output/generators/hooks-config.ts
    - tests/output/generators/agents/pr-feedback.test.ts
    - tests/output/generators/hooks-config.test.ts
  modified: []

key-decisions:
  - "PR feedback agent is standalone generator separate from 8-agent AGENT_GENERATORS registry"
  - "Agent outputs to .agents/pr-feedback/AGENT.md (not .claude/agents/) for clear separation"
  - "Hook config returns typed object for merging into settings.json, not a GeneratedFile"

patterns-established:
  - "Standalone agent generator: returns GeneratedFile[] but not registered in AGENT_GENERATORS"
  - "Hook config factory: boolean-gated function returning Record<string, unknown> | null"

requirements-completed: [INTG-05, INTG-06, INTG-07]

# Metrics
duration: 4min
completed: 2026-03-14
---

# Phase 6 Plan 3: PR Feedback Agent & Hook Config Summary

**Reviewer-agnostic PR feedback agent with 3-round autonomous fix cycle and PostToolUse git push hook trigger**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-14T18:10:14Z
- **Completed:** 2026-03-14T18:14:08Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- PR feedback agent generator produces reviewer-agnostic config handling human, Codacy, SonarQube, Reviewdog reviewers
- 3-round autonomous fix cycle with circuit breaker that comments on PR with unresolved items
- Wait-for-review-completion polling before acting (avoids partial feedback)
- Hook config generator produces PostToolUse Bash matcher with agent-type hook and 600s timeout
- Manual trigger mode for single-round cleanup pass

## Task Commits

Each task was committed atomically:

1. **Task 1: Generate PR feedback agent config** - `3d4ed8d` (feat)
2. **Task 2: Generate Claude Code hook config for git push trigger** - `2e86861` (feat)

_Note: TDD tasks - tests written first (RED), then implementation (GREEN), committed together._

## Files Created/Modified
- `src/output/generators/agents/pr-feedback.ts` - PR feedback agent config generator with line-builder pattern
- `src/output/generators/hooks-config.ts` - Claude Code hook config generator for git push trigger
- `tests/output/generators/agents/pr-feedback.test.ts` - 12 tests covering agent output content
- `tests/output/generators/hooks-config.test.ts` - 7 tests covering hook config structure and disabled state

## Decisions Made
- PR feedback agent is a standalone generator separate from the 8-agent AGENT_GENERATORS registry, since it has a different output path (.agents/ vs .claude/agents/) and different lifecycle
- Agent outputs to .agents/pr-feedback/AGENT.md for clear separation from core agents
- Hook config returns a plain object (not GeneratedFile) since it merges into settings.json rather than being a standalone file
- Agent uses balanced tier (sonnet) with FULL_TOOLS since it needs Write/Edit to fix code

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- PR feedback agent generator ready for integration into writer pipeline
- Hook config generator ready for merging into settings.json generation
- Both generators await integration when writer pipeline is extended for Phase 6

## Self-Check: PASSED

- [x] src/output/generators/agents/pr-feedback.ts exists
- [x] src/output/generators/hooks-config.ts exists
- [x] tests/output/generators/agents/pr-feedback.test.ts exists
- [x] tests/output/generators/hooks-config.test.ts exists
- [x] Commit 3d4ed8d exists (Task 1)
- [x] Commit 2e86861 exists (Task 2)
- [x] All 19 tests pass

---
*Phase: 06-integrations-mcp*
*Completed: 2026-03-14*
