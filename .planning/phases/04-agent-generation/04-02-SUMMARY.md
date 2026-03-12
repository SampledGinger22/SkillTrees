---
phase: 04-agent-generation
plan: 02
subsystem: agents
tags: [agent-generation, claude-code, opus-tier, adversarial-review, owasp, convergence]

# Dependency graph
requires:
  - phase: 04-agent-generation
    plan: 01
    provides: "AgentDefinition, buildAgentFile, domainAuthoritySection, MODEL_TIER_MAP, AGENT_TOOLS"
  - phase: 03-skill-generation
    provides: "GeneratedFile type, projectReferences, structuralStrategyLines, buildStackArray, inferProjectType"
provides:
  - "generateEngineerAgent function with project-specific implementation prompts"
  - "generateSecurityAgent function with OWASP checklist and conditional compliance"
  - "generatePrReviewerAgent function with convention enforcement and cross-file analysis"
  - "generateAdversarialAgent function with 3+3 round workflow and finding categorization"
affects: [04-03, 04-04]

# Tech tracking
tech-stack:
  added: []
  patterns: ["conditional compliance section based on discussion data", "adversarial 3+3 round convergence workflow", "finding categorization with auto-routing"]

key-files:
  created:
    - "src/output/generators/agents/engineer.ts"
    - "src/output/generators/agents/security.ts"
    - "src/output/generators/agents/pr-reviewer.ts"
    - "src/output/generators/agents/adversarial.ts"
    - "tests/output/generators/agents/engineer.test.ts"
    - "tests/output/generators/agents/security.test.ts"
    - "tests/output/generators/agents/pr-reviewer.test.ts"
    - "tests/output/generators/agents/adversarial.test.ts"
  modified: []

key-decisions:
  - "Engineer gets memory: project for cross-session learning; other quality-tier agents do not"
  - "Security compliance section conditionally rendered based on discussion.compliance.frameworks"
  - "Adversarial finding categories auto-route to specific agents (spec-flaw->TPM, test-gap->Tester, etc.)"
  - "PR reviewer enforces structural strategies from adopted patterns in addition to code conventions"

patterns-established:
  - "Quality-tier agent generators: AgentDefinition + line-builder body + buildAgentFile pipeline"
  - "Conditional body sections based on discussion data (compliance frameworks)"
  - "Cross-agent awareness via .claude/agent-output/ file convention"
  - "Adversarial 3-round internal + 3-round external review workflow pattern"

requirements-completed: [AGNT-01, AGNT-04, AGNT-07, AGNT-08, METH-02]

# Metrics
duration: 4min
completed: 2026-03-12
---

# Phase 04 Plan 02: Quality-Tier Agent Generators Summary

**4 opus-tier agent generators: engineer with project refs and memory, security with conditional OWASP/compliance, PR reviewer with convention enforcement, adversarial with 3+3 round convergence workflow**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-12T17:47:55Z
- **Completed:** 2026-03-12T17:52:00Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Engineer agent with project-specific commands, structural strategies, 4 preloaded skills, and cross-session memory
- Security agent with OWASP Top 10 checklist, conditional compliance section, and dependency audit instructions
- PR reviewer agent with convention enforcement from walkthrough data and cross-file impact analysis
- Adversarial reviewer with explicit "find the flaw" mindset, 3+3 round workflow, finding categorization (METH-04), and convergence criteria (METH-03)
- 31 new tests across 4 test files, 112 total agent tests passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Engineer and Security agent generators**
   - `5ccc826` (test) - Failing tests for engineer and security agents
   - `e5f3c6a` (feat) - Implementation of engineer and security generators
2. **Task 2: PR Reviewer and Adversarial Reviewer agent generators**
   - `72b9859` (test) - Failing tests for PR reviewer and adversarial agents
   - `700ebe4` (feat) - Implementation of PR reviewer and adversarial generators

_Note: TDD tasks have RED (test) then GREEN (feat) commits._

## Files Created/Modified
- `src/output/generators/agents/engineer.ts` - generateEngineerAgent with project refs, strategies, workflow, conventions
- `src/output/generators/agents/security.ts` - generateSecurityAgent with OWASP, conditional compliance, dependency audit
- `src/output/generators/agents/pr-reviewer.ts` - generatePrReviewerAgent with convention enforcement, cross-file impact
- `src/output/generators/agents/adversarial.ts` - generateAdversarialAgent with find-the-flaw, 3+3 rounds, categorization
- `tests/output/generators/agents/engineer.test.ts` - 9 tests for engineer agent
- `tests/output/generators/agents/security.test.ts` - 7 tests for security agent
- `tests/output/generators/agents/pr-reviewer.test.ts` - 7 tests for PR reviewer agent
- `tests/output/generators/agents/adversarial.test.ts` - 8 tests for adversarial agent

## Decisions Made
- Engineer is the only quality-tier agent with `memory: project` -- cross-session learning most valuable for implementation context
- Security compliance section uses conditional rendering: only emitted when `discussion.compliance.frameworks` is non-empty
- Adversarial finding categories auto-route to relevant agents: spec-flaw->TPM, test-gap->Tester, implementation-bug->Engineer, convention-violation->PR Reviewer
- PR reviewer gets both code conventions (naming, quotes, etc.) AND structural strategies (adopted patterns) for enforcement

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All 4 quality-tier agents complete and tested
- Balanced-tier (tester, QA) and budget-tier (TPM, support) agents ready for Plan 03
- Agent registry and GUIDE.md ready for Plan 04 integration

---
*Phase: 04-agent-generation*
*Completed: 2026-03-12*
