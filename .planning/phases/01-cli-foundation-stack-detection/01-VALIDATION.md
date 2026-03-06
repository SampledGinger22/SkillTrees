---
phase: 1
slug: cli-foundation-stack-detection
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-06
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.x |
| **Config file** | vitest.config.ts (Wave 0 creates) |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --coverage` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --coverage`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | UX-01, UX-02, UX-07 | integration | `npx vitest run tests/cli` | W0 | pending |
| 01-02-01 | 02 | 1 | SCAN-01, SCAN-06 | unit | `npx vitest run tests/scanners/stack` | W0 | pending |
| 01-02-02 | 02 | 1 | SCAN-03, SCAN-04, SCAN-12 | unit | `npx vitest run tests/scanners/git` | W0 | pending |
| 01-02-03 | 02 | 1 | SCAN-05, SCAN-13, SCAN-14 | unit | `npx vitest run tests/scanners/code` | W0 | pending |
| 01-02-04 | 02 | 1 | SCAN-02 | unit | `npx vitest run tests/scanners/structure` | W0 | pending |
| 01-02-05 | 02 | 1 | SCAN-07, SCAN-08, SCAN-09, SCAN-10 | unit | `npx vitest run tests/scanners/deep` | W0 | pending |
| 01-02-06 | 02 | 1 | SCAN-17, SCAN-18, SCAN-19, SCAN-20 | unit | `npx vitest run tests/scanners/resilience` | W0 | pending |
| 01-03-01 | 03 | 2 | SCAN-11, SCAN-15, SCAN-16 | integration | `npx vitest run tests/pipeline` | W0 | pending |
| 01-03-02 | 03 | 2 | UX-03 | integration | `npx vitest run tests/dry-run` | W0 | pending |
| 01-03-03 | 03 | 2 | UX-06 | unit | `npx vitest run tests/custom-skills` | W0 | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.ts` — Vitest configuration with TypeScript paths
- [ ] `tests/helpers/fixtures.ts` — shared test fixtures (mock repos, marker files)
- [ ] `tests/helpers/mock-git.ts` — mock git history for convention detection tests
- [ ] `tsconfig.json` — TypeScript config (needed before any code)
- [ ] `package.json` — project manifest with all dependencies

*Wave 0 sets up project scaffolding + test infrastructure before any feature work.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| npm global install + postinstall registration | UX-07 | Requires actual npm install -g | 1. `npm pack` 2. `npm install -g ./skilltrees-*.tgz` 3. Verify ~/.claude/ registration |
| @clack/prompts interactive walkthrough | SCAN-11 | Interactive terminal UI | 1. Run against a real repo 2. Verify each category step appears 3. Confirm edit mode works |
| Dry-run preview with no file writes | UX-03 | Needs visual verification | 1. Run with --dry-run 2. Verify scan results shown 3. Verify no files written |

---

## Validation Sign-Off

- [ ] All tasks have automated verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
