---
phase: 01-cli-foundation-stack-detection
plan: 02
subsystem: scanners
tags: [typescript, stack-detection, dependency-analysis, test-coverage, presets, smol-toml, fast-glob]

# Dependency graph
requires:
  - phase: 01-01
    provides: Scanner interface, registry, pipeline runner, shared fs utilities
provides:
  - Stack detection scanner for 9 ecosystems with framework detection
  - Build/test/lint command extraction from package.json, Makefile, CI configs
  - Dependency analyzer detecting deprecated packages and version mismatches
  - Test gap analyzer mapping source-to-test coverage
  - Preset scanner classifying project type with emphasis weights
  - Per-ecosystem parsers (node, python, rust, go, java, dotnet)
affects: [01-03, 01-04, 01-05]

# Tech tracking
tech-stack:
  added: [smol-toml]
  patterns: [marker-file heuristics with weighted scoring, per-ecosystem parser modules, depth-weighted polyglot detection]

key-files:
  created:
    - src/scanners/stack/detector.ts
    - src/scanners/stack/markers.ts
    - src/scanners/stack/parsers/node.ts
    - src/scanners/stack/parsers/python.ts
    - src/scanners/stack/parsers/rust.ts
    - src/scanners/stack/parsers/go.ts
    - src/scanners/stack/parsers/java.ts
    - src/scanners/stack/parsers/dotnet.ts
    - src/scanners/dependencies/analyzer.ts
    - src/scanners/testing/gap-analyzer.ts
    - src/scanners/presets/registry.ts
    - tests/scanners/stack/detector.test.ts
    - tests/scanners/stack/markers.test.ts
    - tests/scanners/dependencies/analyzer.test.ts
    - tests/scanners/testing/gap-analyzer.test.ts
    - tests/scanners/presets/registry.test.ts
  modified: []

key-decisions:
  - "Marker database uses flat array with check functions for framework detection rather than nested config"
  - "TypeScript auto-detected by upgrading JavaScript when tsconfig.json or typescript dep found"
  - "Deprecated packages use heuristic list, not live registry lookup (offline-friendly)"
  - "Test gap uses basename matching across naming conventions (*.test.*, *.spec.*, __tests__/*)"

patterns-established:
  - "Per-ecosystem parser modules: parse(filePath, content) -> structured data"
  - "Depth-weighted detection: root-level markers score higher than nested"
  - "Graceful degradation: try-catch per marker/parser, accumulate warnings"
  - "Preset emphasis weights: numeric scores per quality dimension per project type"

requirements-completed: [SCAN-01, SCAN-06, SCAN-17, SCAN-18, SCAN-19, SCAN-20]

# Metrics
duration: 7min
completed: 2026-03-06
---

# Phase 1 Plan 2: Stack Detection & Analysis Scanners Summary

**Stack detection engine covering 9 ecosystems with marker-file heuristics, dependency analyzer for deprecated packages, test gap coverage mapping, and project-type preset classifier**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-06T19:44:25Z
- **Completed:** 2026-03-06T19:51:11Z
- **Tasks:** 2
- **Files modified:** 16

## Accomplishments
- Stack scanner detecting language, framework, runtime, and package manager from 9 ecosystems (Node, Python, Rust, Go, Java, .NET, Ruby, PHP, Elixir) with confidence levels
- Build/test/lint/dev command extraction from package.json scripts, Makefile targets, and CI configs with confidence ranking
- Polyglot repo support: depth-weighted scoring ranks root-level markers above nested ones
- Dependency analyzer detecting deprecated npm packages (request, moment, tslint, etc.) with suggestions and @types version mismatches
- Test gap analyzer mapping source files to test files across naming conventions (*.test.*, *.spec.*, __tests__/*) with coverage percentage
- Preset scanner classifying projects as ui-app, api, cli, monorepo, data-pipeline, library, or unknown with per-type emphasis weights

## Task Commits

Each task was committed atomically:

1. **Task 1 RED: Stack scanner tests** - `98fda40` (test)
2. **Task 1 GREEN: Stack scanner implementation** - `bfc6253` (feat)
3. **Task 2 RED: Dependency/testing/preset tests** - `afaff59` (test)
4. **Task 2 GREEN: Dependency/testing/preset implementation** - `6fd24ad` (feat)

_Note: TDD tasks have RED (failing tests) and GREEN (implementation) commits._

## Files Created/Modified
- `src/scanners/stack/markers.ts` - Marker database for 9 ecosystems with framework detection checks
- `src/scanners/stack/detector.ts` - StackScanner implementing Scanner interface with weighted detection
- `src/scanners/stack/parsers/node.ts` - package.json parser extracting deps, scripts, engines
- `src/scanners/stack/parsers/python.ts` - pyproject.toml/requirements.txt parser with Poetry detection
- `src/scanners/stack/parsers/rust.ts` - Cargo.toml parser extracting deps, edition, features
- `src/scanners/stack/parsers/go.ts` - go.mod parser extracting module name, version, requires
- `src/scanners/stack/parsers/java.ts` - pom.xml parser extracting groupId, dependencies, Spring Boot
- `src/scanners/stack/parsers/dotnet.ts` - .csproj parser extracting TargetFramework, PackageReferences
- `src/scanners/dependencies/analyzer.ts` - DependencyScanner detecting deprecated deps and mismatches
- `src/scanners/testing/gap-analyzer.ts` - TestGapScanner mapping source-to-test coverage
- `src/scanners/presets/registry.ts` - PresetScanner classifying project type with emphasis weights
- `tests/scanners/stack/detector.test.ts` - 12 tests for stack detection across ecosystems
- `tests/scanners/stack/markers.test.ts` - 6 tests for marker database completeness
- `tests/scanners/dependencies/analyzer.test.ts` - 5 tests for dependency analysis
- `tests/scanners/testing/gap-analyzer.test.ts` - 5 tests for test gap analysis
- `tests/scanners/presets/registry.test.ts` - 6 tests for preset classification

## Decisions Made
- Marker database uses a flat StackMarker array with optional check functions for framework detection -- simpler than nested config, each marker is self-contained
- TypeScript detection auto-upgrades from JavaScript when tsconfig.json or typescript dep found in same project
- Deprecated package detection uses heuristic list (not live npm registry) for offline-friendly, fast scanning
- Test gap matching uses basename extraction across naming conventions rather than path-based matching

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Stack scanner ready to provide context for convention scanners (Plan 03)
- Preset scanner ready to influence scanning emphasis in downstream plans
- All 5 scanners implement Scanner interface and can register with ScannerRegistry
- 38 tests passing across all scanner test files
- Per-ecosystem parsers available for reuse by dependency and convention scanners

## Self-Check: PASSED

All 16 files verified present. All 4 commits verified in git log.

---
*Phase: 01-cli-foundation-stack-detection*
*Completed: 2026-03-06*
