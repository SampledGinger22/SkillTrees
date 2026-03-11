---
phase: 03
slug: skill-generation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-11
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^3.0.0 |
| **Config file** | auto-detected from package.json |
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
| 03-01-01 | 01 | 1 | SKIL-01 | unit | `npx vitest run tests/output/generators/skills/fix-bug.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 1 | SKIL-02 | unit | `npx vitest run tests/output/generators/skills/add-feature.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-01-03 | 01 | 1 | SKIL-03 | unit | `npx vitest run tests/output/generators/skills/add-integration.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-01-04 | 01 | 1 | SKIL-04 | unit | `npx vitest run tests/output/generators/skills/create-pr.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-01-05 | 01 | 1 | SKIL-05 | unit | `npx vitest run tests/output/generators/skills/review-pr.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-01-06 | 01 | 1 | SKIL-06 | unit | `npx vitest run tests/output/generators/skills/document-changes.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-01-07 | 01 | 1 | SKIL-07 | unit | `npx vitest run tests/output/generators/skills/spec.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-01-08 | 01 | 1 | SKIL-08 | unit | `npx vitest run tests/output/generators/skills/health.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 1 | SKIL-09 | unit | `npx vitest run tests/output/generators/skills/shared.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-02-02 | 02 | 1 | SKIL-10 | unit | covered by per-skill tests | ❌ W0 | ⬜ pending |
| 03-02-03 | 02 | 1 | METH-01 | unit | covered by SKIL-07 test | ❌ W0 | ⬜ pending |
| 03-02-04 | 02 | 1 | METH-05 | unit | `npx vitest run tests/output/generators/skills/shared.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-02-05 | 02 | 1 | METH-06 | unit | `npx vitest run tests/output/generators/best-practices.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-02-06 | 02 | 1 | METH-07 | unit | covered by SKIL-01 and SKIL-02 tests | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 2 | ALL | integration | `npx vitest run tests/output/generators/skills/integration.test.ts -x` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/output/generators/skills/fix-bug.test.ts` — stubs for SKIL-01
- [ ] `tests/output/generators/skills/add-feature.test.ts` — stubs for SKIL-02
- [ ] `tests/output/generators/skills/add-integration.test.ts` — stubs for SKIL-03
- [ ] `tests/output/generators/skills/create-pr.test.ts` — stubs for SKIL-04
- [ ] `tests/output/generators/skills/review-pr.test.ts` — stubs for SKIL-05
- [ ] `tests/output/generators/skills/document-changes.test.ts` — stubs for SKIL-06
- [ ] `tests/output/generators/skills/spec.test.ts` — stubs for SKIL-07
- [ ] `tests/output/generators/skills/health.test.ts` — stubs for SKIL-08
- [ ] `tests/output/generators/skills/shared.test.ts` — stubs for SKIL-09, METH-05
- [ ] `tests/output/generators/best-practices.test.ts` — stubs for METH-06
- [ ] `tests/output/generators/skills/integration.test.ts` — stubs for integration

*Existing infrastructure covers framework installation.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Generated skill UX feels natural | ALL | Subjective quality | Run tool on sample project, review skill output readability |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
