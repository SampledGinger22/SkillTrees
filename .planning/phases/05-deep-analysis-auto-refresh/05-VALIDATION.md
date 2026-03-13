---
phase: 05
slug: deep-analysis-auto-refresh
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-13
---

# Phase 05 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 3.x |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | DEEP-01 | unit | `npx vitest run tests/scanners/schema/detector.test.ts -t "deep" -x` | Existing file, new tests needed | ⬜ pending |
| 05-01-02 | 01 | 1 | DEEP-02 | unit | `npx vitest run tests/scanners/workflows/detector.test.ts -t "deep" -x` | Existing file, new tests needed | ⬜ pending |
| 05-01-03 | 01 | 1 | DEEP-03 | unit | `npx vitest run tests/scanners/dependencies/graph.test.ts -t "transitive" -x` | Existing file, new tests needed | ⬜ pending |
| 05-01-04 | 01 | 1 | DEEP-04 | unit | `npx vitest run tests/scanners/purity/classifier.test.ts -t "effect" -x` | Existing file, new tests needed | ⬜ pending |
| 05-02-01 | 02 | 1 | DEEP-05 | unit | `npx vitest run tests/maps/frontmatter.test.ts -x` | ❌ W0 | ⬜ pending |
| 05-02-02 | 02 | 1 | HOOK-01 | unit | `npx vitest run tests/maps/refresh.test.ts -x` | ❌ W0 | ⬜ pending |
| 05-02-03 | 02 | 1 | HOOK-02 | unit | `npx vitest run tests/maps/refresh.test.ts -t "incremental" -x` | ❌ W0 | ⬜ pending |
| 05-02-04 | 02 | 1 | HOOK-03 | unit | `npx vitest run tests/maps/drift.test.ts -x` | ❌ W0 | ⬜ pending |
| 05-02-05 | 02 | 1 | HOOK-04 | unit | `npx vitest run tests/maps/frontmatter.test.ts -t "triggered" -x` | ❌ W0 | ⬜ pending |
| 05-03-01 | 03 | 2 | OPS-02 | unit | `npx vitest run tests/output/generators/session-continuity.test.ts -x` | ❌ W0 | ⬜ pending |
| 05-03-02 | 03 | 2 | OPS-04 | unit | `npx vitest run tests/output/generators/decision-template.test.ts -x` | ❌ W0 | ⬜ pending |
| 05-03-03 | 03 | 2 | OPS-05 | unit | `npx vitest run tests/output/generators/commitlint-template.test.ts -x` | ❌ W0 | ⬜ pending |
| 05-03-04 | 03 | 2 | OPS-06 | unit | `npx vitest run tests/cli/ -x` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/maps/frontmatter.test.ts` — stubs for DEEP-05, HOOK-04
- [ ] `tests/maps/schema-map.test.ts` — stubs for DEEP-01 map rendering
- [ ] `tests/maps/workflow-map.test.ts` — stubs for DEEP-02 map rendering
- [ ] `tests/maps/dependency-map.test.ts` — stubs for DEEP-03 map rendering
- [ ] `tests/maps/purity-map.test.ts` — stubs for DEEP-04 map rendering
- [ ] `tests/maps/refresh.test.ts` — stubs for HOOK-01, HOOK-02
- [ ] `tests/maps/drift.test.ts` — stubs for HOOK-03
- [ ] `tests/maps/generator.test.ts` — stubs for map orchestration
- [ ] `tests/output/generators/session-continuity.test.ts` — stubs for OPS-02
- [ ] `tests/output/generators/decision-template.test.ts` — stubs for OPS-04
- [ ] `tests/output/generators/commitlint-template.test.ts` — stubs for OPS-05
- [ ] `tests/cli/status.test.ts` — stubs for OPS-06
- [ ] `tests/cli/refresh.test.ts` — stubs for OPS-06
- [ ] `tests/cli/journal.test.ts` — stubs for OPS-06

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Convention drift alerts render correctly in terminal | HOOK-03 | Visual formatting verification | Run `skilltrees analyze` on a project with intentional style drift, verify colored output |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
