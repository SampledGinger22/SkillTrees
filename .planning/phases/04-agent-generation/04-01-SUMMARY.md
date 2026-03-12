---
phase: 04-agent-generation
plan: 01
subsystem: agents
tags: [agent-generation, claude-code, yaml-frontmatter, model-tiers, review-settings]

# Dependency graph
requires:
  - phase: 03-skill-generation
    provides: "GeneratedFile type, buildFrontmatter pattern, skills/shared.ts helpers"
provides:
  - "AgentName, ModelTier, ReviewSettings types in shared/types.ts"
  - "AgentDefinition interface and buildAgentFrontmatter/buildAgentFile builders"
  - "domainAuthoritySection and budgetTierSection helpers"
  - "AGENT_TOOLS map with per-agent tool allowlists"
  - "generateReviewSettings producing .claude/review-settings.json"
affects: [04-02, 04-03, 04-04]

# Tech tracking
tech-stack:
  added: []
  patterns: ["AgentDefinition builder pattern", "comma-separated tools in YAML frontmatter", "domain authority section per agent", "budget-tier explicit numbered steps"]

key-files:
  created:
    - "src/output/generators/agents/shared.ts"
    - "src/output/generators/agents/tools.ts"
    - "src/output/generators/agents/review-settings.ts"
    - "tests/output/generators/agents/fixtures.ts"
    - "tests/output/generators/agents/shared.test.ts"
    - "tests/output/generators/agents/review-settings.test.ts"
  modified:
    - "src/shared/types.ts"

key-decisions:
  - "Tools field uses comma-separated string format per Claude Code convention, not YAML array"
  - "Engineer and tester get full tools (Write, Edit); all other agents read-only"
  - "Re-export skills/shared helpers through agents/shared for clean import paths"
  - "Domain authority text per-agent with shared ground truth rules"

patterns-established:
  - "AgentDefinition -> buildAgentFrontmatter -> buildAgentFile pipeline mirrors SkillDefinition pattern"
  - "budgetTierSection for explicit numbered steps in haiku-tier agents"
  - "AGENT_TOOLS static map separating implementation vs review agents"

requirements-completed: [AGNT-09, AGNT-10, AGNT-11, METH-03, METH-04, OPS-03]

# Metrics
duration: 3min
completed: 2026-03-12
---

# Phase 04 Plan 01: Agent Generation Foundation Summary

**AgentDefinition builder with YAML frontmatter, 8-agent tool allowlists, domain authority sections, and review settings JSON generator**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-12T17:42:12Z
- **Completed:** 2026-03-12T17:45:17Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- AgentName (8 agents), ModelTier, and ReviewSettings types added to shared/types.ts
- AgentDefinition interface with buildAgentFrontmatter (comma-separated tools), buildAgentFile, domainAuthoritySection, and budgetTierSection in agents/shared.ts
- AGENT_TOOLS map: engineer/tester get full tools, all others read-only
- Review settings generator producing .claude/review-settings.json with convergence criteria and finding categories
- 37 tests covering all behaviors, 452 total suite tests passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Agent shared types, AgentDefinition builder, tool allowlists, and domain authority**
   - `1c55712` (test) - Failing tests for shared types and builders
   - `5f6f870` (feat) - Implementation of types, builders, tools map
2. **Task 2: Review settings config generator**
   - `0a38585` (test) - Failing tests for review settings
   - `0384f52` (feat) - Implementation of generateReviewSettings

_Note: TDD tasks have RED (test) then GREEN (feat) commits._

## Files Created/Modified
- `src/shared/types.ts` - Added AgentName, ModelTier, ReviewSettings types
- `src/output/generators/agents/shared.ts` - AgentDefinition, buildAgentFrontmatter, buildAgentFile, domainAuthoritySection, budgetTierSection, MODEL_TIER_MAP; re-exports skills/shared helpers
- `src/output/generators/agents/tools.ts` - AGENT_TOOLS map with per-agent tool allowlists
- `src/output/generators/agents/review-settings.ts` - generateReviewSettings producing JSON config
- `tests/output/generators/agents/fixtures.ts` - Re-exports makeWalkthrough/makeDiscussion from skills
- `tests/output/generators/agents/shared.test.ts` - 28 tests for types, builders, tools, domain authority
- `tests/output/generators/agents/review-settings.test.ts` - 9 tests for review settings generator

## Decisions Made
- Tools field uses comma-separated string format (`tools: Read, Glob, Grep`) per Claude Code convention, not YAML array syntax
- Engineer and tester get full tools (Read, Glob, Grep, Bash, Write, Edit); all other 6 agents get read-only (Read, Glob, Grep, Bash)
- Re-exported projectReferences, buildStackArray, inferProjectType, structuralStrategyLines through agents/shared.ts so agent generators import from one location
- Domain authority section includes per-agent domain description + shared ground truth rules (defer to CLAUDE.md, never contradict conventions, flag but don't act on cross-domain issues)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All shared types, builders, and infrastructure ready for Plans 02-04 to build individual agent generators
- AGENT_TOOLS, MODEL_TIER_MAP, domainAuthoritySection, budgetTierSection all exported and tested
- Review settings generator ready for integration into writer pipeline

---
*Phase: 04-agent-generation*
*Completed: 2026-03-12*
