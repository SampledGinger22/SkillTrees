---
phase: 04-agent-generation
plan: 03
subsystem: agents
tags: [agent-generation, claude-code, tester, qa, tpm, support, budget-tier, balanced-tier]

# Dependency graph
requires:
  - phase: 04-agent-generation
    provides: "AgentDefinition, buildAgentFile, domainAuthoritySection, budgetTierSection, AGENT_TOOLS, MODEL_TIER_MAP from Plan 01"
provides:
  - "generateTesterAgent function (balanced tier, sonnet)"
  - "generateQaAgent function (balanced tier, sonnet)"
  - "generateTpmAgent function (budget tier, haiku)"
  - "generateSupportAgent function (budget tier, haiku)"
affects: [04-04]

# Tech tracking
tech-stack:
  added: []
  patterns: ["mutation testing tool selection by language", "project-type-specific test guidance", "budgetTierSection for all budget-tier workflow sections"]

key-files:
  created:
    - "src/output/generators/agents/tester.ts"
    - "src/output/generators/agents/qa.ts"
    - "src/output/generators/agents/tpm.ts"
    - "src/output/generators/agents/support.ts"
    - "tests/output/generators/agents/tester.test.ts"
    - "tests/output/generators/agents/qa.test.ts"
    - "tests/output/generators/agents/tpm.test.ts"
    - "tests/output/generators/agents/support.test.ts"
  modified: []

key-decisions:
  - "Mutation testing tool selected by language: Stryker for TS/JS, mutmut for Python, pitest for Java/Kotlin"
  - "Budget-tier agents use budgetTierSection for ALL workflow sections with zero 'use your judgment' instructions"
  - "Tester gets project-type-specific guidance (API/UI/CLI/library) based on framework detection"
  - "QA references discussion workflow fields directly for acceptance criteria context"

patterns-established:
  - "Budget-tier agents: every workflow section uses budgetTierSection with explicit numbered steps and concrete conditions"
  - "Balanced-tier agents: structured markdown sections with domain-specific guidance but room for model reasoning"
  - "Mutation testing tool selection: language-based heuristic (Stryker/mutmut/pitest)"

requirements-completed: [AGNT-02, AGNT-03, AGNT-05, AGNT-06]

# Metrics
duration: 4min
completed: 2026-03-12
---

# Phase 04 Plan 03: Tester, QA, TPM, and Support Agent Generators Summary

**Tester/QA balanced-tier agents with test strategy and acceptance criteria; TPM/Support budget-tier agents with explicitly numbered checklists for haiku model**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-12T17:47:57Z
- **Completed:** 2026-03-12T17:52:40Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Tester agent generator with test environment, strategy, coverage analysis, mutation testing (Stryker/mutmut/pitest by language), and cross-agent awareness
- QA agent generator with acceptance criteria from discussion workflow, edge case validation, regression checking, and quality gates
- TPM agent generator with budgetTierSection for priority assessment (P1/P2/P3), scope tracking, and status reporting -- zero ambiguous instructions
- Support agent generator with budgetTierSection for issue triage, reproduction steps, and user communication -- all with concrete examples
- 44 new tests (12 tester, 9 QA, 12 TPM, 11 support), 527 total suite tests passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Tester and QA agent generators (balanced tier)**
   - `938718e` (test) - Failing tests for tester and QA agents
   - `c42cbf4` (feat) - Implementation of tester and QA generators
2. **Task 2: TPM and Customer Support agent generators (budget tier)**
   - `7a8a129` (test) - Failing tests for TPM and support agents
   - `804e788` (feat) - Implementation of TPM and support generators

_Note: TDD tasks have RED (test) then GREEN (feat) commits._

## Files Created/Modified
- `src/output/generators/agents/tester.ts` - Balanced-tier tester agent with test strategy, coverage analysis, mutation testing
- `src/output/generators/agents/qa.ts` - Balanced-tier QA agent with acceptance criteria, validation approach, quality gates
- `src/output/generators/agents/tpm.ts` - Budget-tier TPM agent with explicit priority/scope/status checklists
- `src/output/generators/agents/support.ts` - Budget-tier support agent with explicit triage/reproduction/communication checklists
- `tests/output/generators/agents/tester.test.ts` - 12 tests for tester generator
- `tests/output/generators/agents/qa.test.ts` - 9 tests for QA generator
- `tests/output/generators/agents/tpm.test.ts` - 12 tests for TPM generator
- `tests/output/generators/agents/support.test.ts` - 11 tests for support generator

## Decisions Made
- Mutation testing tool selected by language: Stryker for TS/JS, mutmut for Python, pitest for Java/Kotlin (consistent with Phase 3 decision)
- Budget-tier agents use budgetTierSection for ALL workflow sections -- no free-form instructions for haiku model
- Tester adapts test strategy guidance based on project type (API: endpoint testing, UI: component testing, CLI: command testing)
- QA references discussion.workflow fields (codeReviewProcess, featureProcess, testingCycle) directly in acceptance criteria

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All 4 agents in this plan ready for integration into AGENT_GENERATORS registry (Plan 04)
- Combined with Plan 02 agents (engineer, security, PR reviewer, adversarial), all 8 agent generators will be complete
- Plan 04 can compose the registry, GUIDE.md, and writer integration

---
*Phase: 04-agent-generation*
*Completed: 2026-03-12*
