---
phase: 04-agent-generation
verified: 2026-03-12T13:05:00Z
status: passed
score: 17/17 must-haves verified
re_verification: false
---

# Phase 4: Agent Generation Verification Report

**Phase Goal:** User gets a multi-agent team (engineer, tester, QA, security, TPM, support, PR reviewer, adversarial reviewer) where each agent is tailored to the scanned project with explicit hierarchy and conflict resolution
**Verified:** 2026-03-12T13:05:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | AgentName type covers all 8 agents | VERIFIED | `src/shared/types.ts` exports union of 8 values: engineer, tester, qa, security, tpm, support, pr-reviewer, adversarial |
| 2 | ModelTier type maps to Claude Code model aliases (opus/sonnet/haiku) | VERIFIED | `MODEL_TIER_MAP` in `agents/shared.ts` maps quality->opus, balanced->sonnet, budget->haiku |
| 3 | buildAgentFile produces valid YAML frontmatter + markdown body | VERIFIED | `buildAgentFrontmatter` writes comma-separated tools per Claude Code convention; `buildAgentFile` combines with `\n\n` separator |
| 4 | Tool allowlists correctly separate read-only from full-access agents | VERIFIED | `AGENT_TOOLS` in `tools.ts`: engineer+tester get FULL_TOOLS (Write, Edit included); all 6 others get READ_ONLY_TOOLS |
| 5 | Domain authority section generated per agent with correct boundaries | VERIFIED | `domainAuthoritySection()` has per-agent domain text plus shared ground truth (defer to CLAUDE.md, no cross-domain action) |
| 6 | Review settings JSON contains convergence criteria and finding categories | VERIFIED | `generateReviewSettings` produces `convergenceSeverity: 'high'`, `maxInternalRounds: 3`, `maxExternalRounds: 3`, `autoRouteFindings: true`, 4 findingCategories |
| 7 | Engineer agent references project test/build/lint commands and code conventions | VERIFIED | `engineer.ts` reads `projectReferences(walkthrough)` and conditionally emits testCommand, buildCommand, lintCommand, naming, quotes, commitFormat, branchNaming |
| 8 | Security agent references compliance frameworks from discussion and dependency data | VERIFIED | `security.ts` conditionally renders `## Compliance` section from `discussion.compliance.frameworks`; omits when empty |
| 9 | PR reviewer agent references code conventions and structural strategies | VERIFIED | `pr-reviewer.ts` uses `projectReferences` and `structuralStrategyLines` for Convention Enforcement section |
| 10 | Adversarial reviewer encodes 3+3 round workflow with find-the-flaw mindset | VERIFIED | `adversarial.ts`: explicit "find the flaw" role intro, 3-round Internal Review Workflow, 3-round External Review Workflow, Finding Categorization (METH-04), Convergence Criteria (METH-03) |
| 11 | All 4 quality-tier agents have domain authority sections and use opus model | VERIFIED | All 4 (engineer, security, pr-reviewer, adversarial) call `domainAuthoritySection()` and use `MODEL_TIER_MAP.quality` (opus) |
| 12 | Tester references actual test framework and test command from walkthrough | VERIFIED | `tester.ts` emits testCommand from `projectReferences(walkthrough)`, adapts guidance by `projectTypeTestGuidance`, includes mutation testing tool selection by language |
| 13 | QA agent references acceptance criteria patterns from discussion | VERIFIED | `qa.ts` emits `discussion.workflow.codeReviewProcess`, `featureProcess`, `testingCycle` in Acceptance Criteria section |
| 14 | TPM agent uses budget-tier explicit numbered-step prompts with no ambiguity | VERIFIED | `tpm.ts` uses `budgetTierSection()` for Priority Assessment, Scope Tracking, Status Reporting — all with "Follow these steps IN ORDER" preamble |
| 15 | Support agent uses budget-tier explicit prompts with concrete examples | VERIFIED | `support.ts` uses `budgetTierSection()` for Issue Triage, Reproduction Steps, User Communication |
| 16 | generateAllAgents produces exactly 10 files (8 agents + GUIDE.md + review-settings.json) | VERIFIED | `index.ts` iterates all 8 AGENT_GENERATORS, then pushes `generateGuide()` and `generateReviewSettings()` — integration test confirms 10 files |
| 17 | Writer pipeline generates agent files with merge marker support for idempotent re-runs | VERIFIED | `writer.ts` step 10 wraps each agent file in `MARKER_START/MARKER_END`; uses `mergeMarkedContent` when `existingFiles.agentFiles[af.path]` exists |

**Score:** 17/17 truths verified

---

### Required Artifacts

#### Plan 01 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/shared/types.ts` | AgentName, ModelTier, ReviewSettings types | VERIFIED | All 3 types exported; AgentName has 8 values; ModelTier has 3 values; ReviewSettings interface has 5 fields |
| `src/output/generators/agents/shared.ts` | AgentDefinition, buildAgentFrontmatter, buildAgentFile, domainAuthoritySection | VERIFIED | All 5 exports present and substantive (145 lines); re-exports skills/shared helpers; MODEL_TIER_MAP exported |
| `src/output/generators/agents/tools.ts` | AGENT_TOOLS map | VERIFIED | 23 lines; Record<AgentName, string[]> with correct engineer/tester (FULL) vs all-others (READ_ONLY) split |
| `src/output/generators/agents/review-settings.ts` | generateReviewSettings function | VERIFIED | 39 lines; produces GeneratedFile at `.claude/review-settings.json` with all 5 ReviewSettings fields |

#### Plan 02 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/output/generators/agents/engineer.ts` | generateEngineerAgent function | VERIFIED | 131 lines; returns GeneratedFile[] with path `.claude/agents/st-engineer.md`; opus, quality, full tools, memory: project |
| `src/output/generators/agents/security.ts` | generateSecurityAgent function | VERIFIED | 136 lines; returns `.claude/agents/st-security.md`; opus, quality, read-only tools, conditional compliance |
| `src/output/generators/agents/pr-reviewer.ts` | generatePrReviewerAgent function | VERIFIED | 133 lines; returns `.claude/agents/st-pr-reviewer.md`; opus, quality, read-only tools, structural strategy enforcement |
| `src/output/generators/agents/adversarial.ts` | generateAdversarialAgent function | VERIFIED | 151 lines; returns `.claude/agents/st-adversarial.md`; opus, quality, read-only tools, 3+3 rounds, convergence criteria |

#### Plan 03 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/output/generators/agents/tester.ts` | generateTesterAgent function | VERIFIED | 162 lines; sonnet, balanced, full tools (tester writes test files), mutation tool selection by language |
| `src/output/generators/agents/qa.ts` | generateQaAgent function | VERIFIED | 119 lines; sonnet, balanced, read-only tools, acceptance criteria from discussion.workflow |
| `src/output/generators/agents/tpm.ts` | generateTpmAgent function | VERIFIED | 117 lines; haiku, budget, read-only tools, all sections use budgetTierSection |
| `src/output/generators/agents/support.ts` | generateSupportAgent function | VERIFIED | 112 lines; haiku, budget, read-only tools, all sections use budgetTierSection |

#### Plan 04 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/output/generators/agents/index.ts` | AGENT_GENERATORS registry, generateAllAgents | VERIFIED | 68 lines; Record<AgentName, AgentGenerator> with all 8 mapped; generateAllAgents produces 10 files |
| `src/output/generators/agents/guide.ts` | generateGuide function | VERIFIED | 133 lines; 7 content sections; returns GeneratedFile at `.claude/agents/GUIDE.md` |
| `src/output/writer.ts` | Extended writer with agent generation step | VERIFIED | Step 10 at line 169; uses generateAllAgents; wraps in merge markers; passes agentFiles to existingFiles parameter |
| `src/state/types.ts` | Extended PersistedState with generatedAgents | VERIFIED | `generatedAgents?: string[]` field added to PersistedState interface |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `agents/shared.ts` | `src/shared/types.ts` | import AgentName, ModelTier | WIRED | `import type { AgentName, ModelTier, ProjectType } from '../../../shared/types.js'` — line 10 |
| `agents/shared.ts` | `agents/../skills/shared.ts` | re-export projectReferences, buildStackArray, inferProjectType, structuralStrategyLines | WIRED | export block at lines 13-19 re-exports all 4 helpers |
| `engineer.ts` | `agents/shared.ts` | import buildAgentFile, AgentDefinition, MODEL_TIER_MAP, domainAuthoritySection, projectReferences, buildStackArray, inferProjectType, structuralStrategyLines | WIRED | `import { ... } from './shared.js'` — lines 11-21 |
| `adversarial.ts` | `.claude/review-settings.json` | references path in prompt body | WIRED | Body contains `Reference \`.claude/review-settings.json\`` at multiple points (Internal Review Workflow, Convergence Criteria) |
| `tpm.ts` | `agents/shared.ts` | uses budgetTierSection | WIRED | `budgetTierSection` imported from `./shared.js` and called for Priority Assessment, Scope Tracking, Status Reporting |
| `support.ts` | `agents/shared.ts` | uses budgetTierSection | WIRED | `budgetTierSection` imported from `./shared.js` and called for Issue Triage, Reproduction Steps, User Communication |
| `index.ts` | all 8 agent generators | imports all 8 generate*Agent functions | WIRED | Lines 13-20 import all 8 generators; AGENT_GENERATORS maps all 8 |
| `writer.ts` | `agents/index.ts` | calls generateAllAgents in pipeline | WIRED | `import { generateAllAgents } from './generators/agents/index.js'` — line 19; called at line 169 |
| `writer.ts` | `merge.ts` | wraps agent files in merge markers | WIRED | `mergeMarkedContent(existingContent, af.content)` at line 174; MARKER_START/MARKER_END wrapping at lines 171-172 |
| `cli.ts` | state `generatedAgents` | reads existing agent files for merge support | WIRED | Lines 154-161 read each `generatedAgents` path; passed as `agentFiles` to `writeOutputFiles` at line 166 |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| AGNT-01 | 04-02 | Principal engineer agent config | SATISFIED | `engineer.ts` generates `st-engineer.md` with implementation, architecture, code quality focus |
| AGNT-02 | 04-03 | Tester agent config | SATISFIED | `tester.ts` generates `st-tester.md` with test writing, coverage analysis, mutation testing strategy |
| AGNT-03 | 04-03 | QA agent config | SATISFIED | `qa.ts` generates `st-qa.md` with acceptance testing, edge case validation, regression checking |
| AGNT-04 | 04-02 | Security agent config | SATISFIED | `security.ts` generates `st-security.md` with OWASP review, dependency audit, secrets detection, conditional compliance |
| AGNT-05 | 04-03 | TPM agent config | SATISFIED | `tpm.ts` generates `st-tpm.md` with priority assessment (P1/P2/P3), scope tracking, ticket workflow reference |
| AGNT-06 | 04-03 | Support agent config | SATISFIED | `support.ts` generates `st-support.md` with issue triage, reproduction steps, user communication |
| AGNT-07 | 04-02 | PR reviewer agent config | SATISFIED | `pr-reviewer.ts` generates `st-pr-reviewer.md` with code review, convention checking, cross-file impact analysis |
| AGNT-08 | 04-02 | Adversarial review agent config | SATISFIED | `adversarial.ts` generates `st-adversarial.md` with "find the flaw" mindset, 3+3 rounds, finding categorization |
| AGNT-09 | 04-01, 04-04 | All agent configs project-specific | SATISFIED | Each agent uses `projectReferences(walkthrough)`, `buildStackArray`, `inferProjectType`, `structuralStrategyLines` for project-tailored content; integration test asserts non-empty project-specific content |
| AGNT-10 | 04-01, 04-04 | Agent configs define explicit hierarchy and shared ground truth | SATISFIED | `domainAuthoritySection()` in every agent; `GUIDE.md` Hierarchy section explains domain authority model and conflict escalation to user |
| AGNT-11 | 04-01 | Each agent specifies model profile tier | SATISFIED | `ModelTier` field in every AgentDefinition; `tier` in YAML frontmatter; GUIDE.md Model Tiers section explains assignments |
| METH-02 | 04-02 | Adversarial review with "find the flaw" mindset | SATISFIED | `adversarial.ts`: "Your job is to find the flaw. Assume code has bugs until proven otherwise. Do NOT rubber-stamp." |
| METH-03 | 04-01, 04-02 | Convergence criteria: done = no meaningful issues found | SATISFIED | `adversarial.ts` Convergence Criteria section defines "done" as "no reviewer finds meaningful issues at or above configured severity" |
| METH-04 | 04-01, 04-02 | Feedback integration: findings route to correct phase | SATISFIED | `adversarial.ts` Finding Categorization: spec-flaw->TPM, test-gap->Tester, implementation-bug->Engineer, convention-violation->PR Reviewer |
| OPS-03 | 04-01 | Model profile system quality/balanced/budget per agent role | SATISFIED | `ModelTier` type in types.ts; `MODEL_TIER_MAP` in agents/shared.ts; quality=opus (engineer/security/pr-reviewer/adversarial), balanced=sonnet (tester/qa), budget=haiku (tpm/support) |

All 15 required IDs accounted for. No orphaned requirements detected for Phase 4.

---

### Anti-Patterns Found

None. Grep across all `src/output/generators/agents/` files returned zero matches for TODO, FIXME, PLACEHOLDER, `return null`, `return {}`, `return []`.

---

### Human Verification Required

#### 1. Agent file runtime usability in Claude Code

**Test:** Initialize a real project with the CLI, then invoke one of the generated agent files (e.g., `@.claude/agents/st-engineer.md`) within a Claude Code session.
**Expected:** Claude Code loads the agent with the correct model tier, tool allowlist, and system prompt; the agent responds with project-specific context (actual test commands, naming conventions, etc.).
**Why human:** Cannot verify Claude Code agent invocation or model-tier selection programmatically from the codebase alone.

#### 2. GUIDE.md hierarchy and conflict resolution clarity

**Test:** Read `.claude/agents/GUIDE.md` on a generated project and assess whether the Hierarchy section is clear enough for a user to understand how to resolve agent conflicts.
**Expected:** User understands that cross-domain conflicts escalate to them and that all agents defer to CLAUDE.md; no ambiguity about who "wins."
**Why human:** Prose clarity and usability are subjective — requires human judgment.

#### 3. Budget-tier prompt effectiveness with haiku model

**Test:** Invoke `st-tpm.md` or `st-support.md` in a Claude Code session using haiku model and give it a typical task (e.g., triage a bug report).
**Expected:** The numbered-step structure compensates for haiku's lighter reasoning; the agent follows the explicit checklist without hallucinating steps or skipping conditions.
**Why human:** Behavioral quality of a language model on structured prompts requires live testing.

---

### Summary

Phase 4 goal is fully achieved. The codebase contains all 8 agent generators (engineer, tester, QA, security, TPM, support, PR reviewer, adversarial), each producing a Claude Code-compatible YAML frontmatter + system prompt body tailored to the scanned project. The full generation pipeline is wired end-to-end:

1. **Foundation** (Plan 01): Shared types (AgentName, ModelTier, ReviewSettings), builders (buildAgentFrontmatter, buildAgentFile, domainAuthoritySection, budgetTierSection), tool allowlists, and review settings generator are all substantive and tested.

2. **Quality-tier agents** (Plan 02): Engineer (opus, full tools, memory, project refs), security (opus, conditional OWASP/compliance), PR reviewer (opus, convention enforcement), and adversarial (opus, 3+3 round workflow, METH-02/03/04 fully encoded) are all substantive — not stubs.

3. **Balanced/budget-tier agents** (Plan 03): Tester (sonnet, mutation testing by language, project-type guidance), QA (sonnet, discussion workflow refs), TPM (haiku, budgetTierSection throughout), support (haiku, budgetTierSection throughout) are all substantive.

4. **Registry and pipeline** (Plan 04): AGENT_GENERATORS maps all 8; generateAllAgents produces exactly 10 files; GUIDE.md explains hierarchy/tiers/overrides; writer.ts step 10 wraps in merge markers; PersistedState.generatedAgents tracks paths; CLI re-run reads existing agent files for merge.

All 15 requirement IDs (AGNT-01 through AGNT-11, METH-02, METH-03, METH-04, OPS-03) are satisfied by substantive, wired implementations. All 546 tests pass with zero regressions. No anti-patterns detected in agent source files. All commit hashes from summaries verified in git history.

---

_Verified: 2026-03-12T13:05:00Z_
_Verifier: Claude (gsd-verifier)_
