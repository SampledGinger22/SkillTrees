---
phase: 4
slug: agent-generation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-12
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest (latest) |
| **Config file** | Implicit via package.json `"test": "vitest"` |
| **Quick run command** | `npx vitest run tests/output/generators/agents/ -x` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run tests/output/generators/agents/ -x`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | AGNT-09, AGNT-10, AGNT-11, OPS-03 | unit | `npx vitest run tests/output/generators/agents/shared.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-02-01 | 02 | 1 | AGNT-01 | unit | `npx vitest run tests/output/generators/agents/engineer.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-02-02 | 02 | 1 | AGNT-02 | unit | `npx vitest run tests/output/generators/agents/tester.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-02-03 | 02 | 1 | AGNT-03 | unit | `npx vitest run tests/output/generators/agents/qa.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-02-04 | 02 | 1 | AGNT-04 | unit | `npx vitest run tests/output/generators/agents/security.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-03-01 | 03 | 1 | AGNT-05 | unit | `npx vitest run tests/output/generators/agents/tpm.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-03-02 | 03 | 1 | AGNT-06 | unit | `npx vitest run tests/output/generators/agents/support.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-03-03 | 03 | 1 | AGNT-07 | unit | `npx vitest run tests/output/generators/agents/pr-reviewer.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-03-04 | 03 | 1 | AGNT-08, METH-02 | unit | `npx vitest run tests/output/generators/agents/adversarial.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-04-01 | 04 | 2 | METH-03, METH-04 | unit | `npx vitest run tests/output/generators/agents/review-settings.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-04-02 | 04 | 2 | AGNT-01-11 | integration | `npx vitest run tests/output/generators/agents/integration.test.ts -x` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/output/generators/agents/fixtures.ts` — shared makeWalkthrough/makeDiscussion (reuse from skills/fixtures.ts or import)
- [ ] `tests/output/generators/agents/shared.test.ts` — AgentDefinition type, buildAgentFrontmatter, buildAgentFile, model tier mapping, domain authority, tool allowlists
- [ ] `tests/output/generators/agents/engineer.test.ts` — engineer agent output structure
- [ ] `tests/output/generators/agents/tester.test.ts` — tester agent output structure
- [ ] `tests/output/generators/agents/qa.test.ts` — QA agent output structure
- [ ] `tests/output/generators/agents/security.test.ts` — security agent with compliance
- [ ] `tests/output/generators/agents/tpm.test.ts` — TPM agent budget-tier explicitness
- [ ] `tests/output/generators/agents/support.test.ts` — support agent budget-tier
- [ ] `tests/output/generators/agents/pr-reviewer.test.ts` — PR reviewer output
- [ ] `tests/output/generators/agents/adversarial.test.ts` — adversarial review workflow encoding
- [ ] `tests/output/generators/agents/review-settings.test.ts` — review settings config
- [ ] `tests/output/generators/agents/integration.test.ts` — generateAllAgents produces 8 agents + GUIDE.md + review settings

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
