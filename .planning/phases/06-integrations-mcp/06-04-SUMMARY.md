---
phase: 06-integrations-mcp
plan: 04
subsystem: integrations
tags: [mcp, skills, agents, jira, github, gitlab, linear, conditional-rendering]

# Dependency graph
requires:
  - phase: 06-integrations-mcp
    provides: IntegrationAnswers type, MCP server detection, curated list
  - phase: 03-skill-generation
    provides: Skill generators (create-pr, review-pr, document-changes) and shared scaffold
  - phase: 04-agent-generation
    provides: Agent generators (tpm, pr-reviewer) and shared scaffold
provides:
  - Conditional MCP tool references in create-pr, review-pr, document-changes skills
  - Conditional Jira/Linear MCP sections in TPM agent
  - Conditional GitHub/GitLab MCP section in PR reviewer agent
  - pr-feedback AgentName and AGENT_TOOLS entry
  - Integration setup reference docs at .claude/docs/integrations/setup.md
affects: [06-05]

# Tech tracking
tech-stack:
  added: []
  patterns: [conditional MCP references via discussion.integrations optional field]

key-files:
  created:
    - tests/output/generators/skills/create-pr-mcp.test.ts
    - tests/output/generators/agents/tpm-mcp.test.ts
  modified:
    - src/prompts/discussion/types.ts
    - src/output/generators/skills/create-pr.ts
    - src/output/generators/skills/review-pr.ts
    - src/output/generators/skills/document-changes.ts
    - src/output/generators/agents/tpm.ts
    - src/output/generators/agents/pr-reviewer.ts
    - src/output/generators/agents/tools.ts
    - src/output/generators/agents/shared.ts
    - src/shared/types.ts
    - src/output/generators/reference-docs.ts

key-decisions:
  - "Optional integrations field on DiscussionResult for backward compatibility with pre-Phase-6 code"
  - "MCP tool references use spread-conditional pattern (spread empty array when not configured)"
  - "pr-feedback gets FULL_TOOLS (Write, Edit) since it needs to implement code fixes from review feedback"

patterns-established:
  - "Conditional MCP references: check discussion.integrations?.field for conditional content injection"
  - "Integration setup docs generated only when at least one non-none integration is configured"

requirements-completed: [INTG-03, INTG-04]

# Metrics
duration: 5min
completed: 2026-03-14
---

# Phase 06 Plan 04: Skill and Agent MCP Extension Summary

**Conditional MCP tool references in 3 skills (create-pr, review-pr, document-changes) and 2 agents (TPM, PR reviewer) with Jira/Linear/GitHub/GitLab support, plus integration setup reference docs**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-14T18:18:08Z
- **Completed:** 2026-03-14T18:22:38Z
- **Tasks:** 2
- **Files modified:** 12

## Accomplishments
- 3 skill generators conditionally inject MCP tool references for GitHub PR creation, Jira ticket linking, GitLab MR fetching
- TPM agent conditionally includes Jira or Linear MCP integration sections with specific tool calls
- PR reviewer agent conditionally includes GitHub or GitLab MCP section for review context
- AgentName type extended with pr-feedback, AGENT_TOOLS includes pr-feedback with full write access
- Reference docs generate integrations/setup.md when integrations configured
- 12 tests covering all MCP integration combinations with backward compatibility

## Task Commits

Each task was committed atomically:

1. **Task 1: Extend skill generators with conditional MCP tool references** - `2a8e87b` (feat)
2. **Task 2: Extend agent generators and reference docs with MCP awareness** - `fd0c94a` (feat)

## Files Created/Modified
- `src/prompts/discussion/types.ts` - Added optional integrations field to DiscussionResult
- `src/output/generators/skills/create-pr.ts` - GitHub MCP for PR creation, Jira MCP for ticket linking, PR feedback note
- `src/output/generators/skills/review-pr.ts` - GitHub/GitLab MCP for PR details in Understand phase
- `src/output/generators/skills/document-changes.ts` - Jira MCP for ticket updates in Publish phase
- `src/output/generators/agents/tpm.ts` - Conditional Jira/Linear MCP integration sections
- `src/output/generators/agents/pr-reviewer.ts` - Conditional GitHub/GitLab MCP section
- `src/output/generators/agents/tools.ts` - Added pr-feedback with FULL_TOOLS
- `src/output/generators/agents/shared.ts` - Added pr-feedback domain authority
- `src/shared/types.ts` - Added pr-feedback to AgentName union
- `src/output/generators/reference-docs.ts` - Integration setup doc generation
- `tests/output/generators/skills/create-pr-mcp.test.ts` - 7 tests for skill MCP integration
- `tests/output/generators/agents/tpm-mcp.test.ts` - 5 tests for agent MCP integration

## Decisions Made
- Optional integrations field on DiscussionResult for backward compatibility (linter converted inline import to top-level import -- functionally equivalent)
- MCP tool references use spread-conditional pattern: `...(condition ? [item] : [])` for clean array building
- pr-feedback gets FULL_TOOLS (Write, Edit) since it implements code fixes from review feedback

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added integrations field to DiscussionResult**
- **Found during:** Task 1
- **Issue:** DiscussionResult had no integrations field; plan assumed discussion.integrations existed
- **Fix:** Added optional IntegrationAnswers field to DiscussionResult interface
- **Files modified:** src/prompts/discussion/types.ts
- **Verification:** All tests pass with and without integrations
- **Committed in:** 2a8e87b (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Essential for the plan's conditional MCP references to work. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All skill and agent generators now MCP-aware
- Ready for Plan 05 (writer pipeline integration) to assemble all generated content

---
*Phase: 06-integrations-mcp*
*Completed: 2026-03-14*

## Self-Check: PASSED

All 12 created/modified files verified present. Both task commits (2a8e87b, fd0c94a) verified in git log.
