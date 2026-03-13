---
phase: 6
slug: integrations-mcp
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-13
---

# Phase 6 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^3.0.0 |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 1 | MCP-01, INTG-01, INTG-02 | unit | `npx vitest run tests/output/generators/integrations/detection.test.ts` | ❌ W0 | ⬜ pending |
| 06-01-02 | 01 | 1 | MCP-02 | unit | `npx vitest run tests/output/generators/integrations/curated-list.test.ts` | ❌ W0 | ⬜ pending |
| 06-01-03 | 01 | 1 | MCP-03 | unit | `npx vitest run tests/prompts/discussion/integrations.test.ts` | ❌ W0 | ⬜ pending |
| 06-02-01 | 02 | 1 | MCP-04 | unit | `npx vitest run tests/output/generators/mcp-json.test.ts` | ❌ W0 | ⬜ pending |
| 06-02-02 | 02 | 1 | MCP-05 | unit | `npx vitest run tests/output/generators/integrations/connection-test.test.ts` | ❌ W0 | ⬜ pending |
| 06-03-01 | 03 | 2 | INTG-03, INTG-04 | unit | `npx vitest run tests/output/generators/skills/create-pr.test.ts` | ❌ W0 | ⬜ pending |
| 06-04-01 | 04 | 2 | INTG-05, INTG-06, INTG-07 | unit | `npx vitest run tests/output/generators/agents/pr-feedback.test.ts` | ❌ W0 | ⬜ pending |
| 06-04-02 | 04 | 2 | INTG-07 | unit | `npx vitest run tests/output/generators/hooks-config.test.ts` | ❌ W0 | ⬜ pending |
| 06-05-01 | 05 | 2 | OPS-01 | unit | `npx vitest run tests/output/generators/wave-parallelism.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/prompts/discussion/integrations.test.ts` — stubs for MCP-03
- [ ] `tests/output/generators/mcp-json.test.ts` — stubs for MCP-04
- [ ] `tests/output/generators/integrations/detection.test.ts` — stubs for MCP-01, INTG-01, INTG-02
- [ ] `tests/output/generators/integrations/curated-list.test.ts` — stubs for MCP-02
- [ ] `tests/output/generators/integrations/connection-test.test.ts` — stubs for MCP-05
- [ ] `tests/output/generators/agents/pr-feedback.test.ts` — stubs for INTG-05, INTG-06, INTG-07
- [ ] `tests/output/generators/hooks-config.test.ts` — stubs for hook generation
- [ ] `tests/output/generators/wave-parallelism.test.ts` — stubs for OPS-01

*All tests are Wave 0 — stubs must be created before execution begins.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| OAuth flow for MCP server auth | MCP-05 | Requires browser interaction and real credentials | 1. Run `skilltrees scan` on a project with GitHub remote 2. Follow OAuth prompts 3. Verify MCP server connects |
| PR feedback agent real-world cycle | INTG-06 | Requires actual PR with real review comments | 1. Push to a branch with open PR 2. Verify agent detects push and reads comments 3. Verify fix-commit-push cycle |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
