---
phase: 2
slug: context-gathering-config-generation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-11
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^3.0.0 |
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
| 02-01-01 | 01 | 1 | DISC-01 | unit | `npx vitest run tests/prompts/discussion/index.test.ts -t "runs discussion"` | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 1 | DISC-02, DISC-04 | unit | `npx vitest run tests/prompts/discussion/categories/workflow.test.ts` | ❌ W0 | ⬜ pending |
| 02-01-03 | 01 | 1 | DISC-03 | unit | `npx vitest run tests/prompts/discussion/categories/conventions.test.ts` | ❌ W0 | ⬜ pending |
| 02-01-04 | 01 | 1 | DISC-05 | unit | `npx vitest run tests/prompts/discussion/categories/autonomy.test.ts` | ❌ W0 | ⬜ pending |
| 02-01-05 | 01 | 1 | DISC-06 | unit | `npx vitest run tests/prompts/discussion/categories/tribal.test.ts` | ❌ W0 | ⬜ pending |
| 02-01-06 | 01 | 1 | DISC-08 | unit | `npx vitest run tests/prompts/discussion/categories/compliance.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 1 | CLMD-01, CLMD-02, CLMD-03, CLMD-04, CLMD-05 | unit | `npx vitest run tests/output/generators/claude-md.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-02 | 02 | 1 | PERM-01, PERM-02, PERM-03, PERM-04 | unit | `npx vitest run tests/output/generators/settings-json.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-03 | 02 | 1 | PERM-05 | unit | `npx vitest run tests/prompts/discussion/categories/permissions.test.ts` | ❌ W0 | ⬜ pending |
| 02-03-01 | 03 | 2 | UX-04 | unit | `npx vitest run tests/output/merge.test.ts` | ❌ W0 | ⬜ pending |
| 02-03-02 | 03 | 2 | UX-05 | unit | `npx vitest run tests/output/generators/onboarding.test.ts` | ❌ W0 | ⬜ pending |
| 02-03-03 | 03 | 2 | DISC-07 | integration | `npx vitest run tests/output/generators/integration.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/prompts/discussion/index.test.ts` — discussion orchestrator stubs
- [ ] `tests/prompts/discussion/categories/workflow.test.ts` — workflow question stubs
- [ ] `tests/prompts/discussion/categories/conventions.test.ts` — convention question stubs
- [ ] `tests/prompts/discussion/categories/autonomy.test.ts` — autonomy question stubs
- [ ] `tests/prompts/discussion/categories/tribal.test.ts` — tribal knowledge stubs
- [ ] `tests/prompts/discussion/categories/compliance.test.ts` — compliance question stubs
- [ ] `tests/prompts/discussion/categories/permissions.test.ts` — permission review UX stubs
- [ ] `tests/output/generators/claude-md.test.ts` — CLAUDE.md generation stubs
- [ ] `tests/output/generators/settings-json.test.ts` — settings.json generation stubs
- [ ] `tests/output/generators/onboarding.test.ts` — onboarding summary stubs
- [ ] `tests/output/merge.test.ts` — idempotent merge logic stubs
- [ ] `tests/output/generators/integration.test.ts` — end-to-end generation stubs

*All tests follow established patterns: `vi.mock('@clack/prompts')`, `createTempRepo()` fixtures, `describe`/`it`/`expect` from Vitest.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Interactive discussion UX feels natural | UX-04 | Subjective user experience | Run `npx skilltrees` on a test repo, complete discussion, verify question flow is logical |
| Compliance consequence preview is informative | DISC-08 | Content quality assessment | Select HIPAA+GDPR, verify preview text accurately describes config impact |
| Onboarding summary is useful | UX-05 | Content quality assessment | Complete full run, read onboarding summary, verify it provides actionable guidance |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
