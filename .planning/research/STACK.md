# Stack Research

**Domain:** CLI tool for codebase analysis and AI assistant configuration generation
**Researched:** 2026-03-06
**Confidence:** HIGH

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| TypeScript | 5.8+ | Language | Type safety is essential for a tool that generates structured configs (CLAUDE.md, agent files, hooks). The project parses, transforms, and emits structured data -- TypeScript catches schema mismatches at compile time. Use `--erasableSyntaxOnly` for direct Node.js execution during dev. |
| Node.js | 22 LTS | Runtime | Current LTS with native ESM, `fs.glob`, `util.parseArgs`, and stable `node --run`. Target >= 20 for compatibility with Commander 14.x. |
| Commander.js | 14.x | CLI framework | 500M weekly downloads, zero dependencies, 18ms startup. This project needs subcommands (`scan`, `generate`, `refresh`, `configure`) with options -- Commander handles this cleanly without the overhead of Oclif's plugin system (135ms startup) or Yargs' 7 dependencies. |
| @clack/prompts | 1.1.x | Interactive prompts | Beautiful, minimal UI for confirm/override flows (convention detection, agent selection). 80% smaller than Inquirer. The "detect + confirm" workflow pattern in PROJECT.md maps directly to clack's `confirm`, `select`, and `multiselect` primitives. |
| tsup | 8.5.x | Build / bundle | Powered by esbuild, zero-config TypeScript bundling. Produces both ESM and CJS from a single config. No Webpack/Rollup complexity needed for a CLI tool. Ships a single executable entry point. |
| Vitest | 4.x | Testing | Native TypeScript and ESM support without transpilation config. Same Vite transform pipeline as tsup. Fast watch mode for TDD during scanner development. |

### File System and Analysis

| Library | Version | Purpose | Why Recommended |
|---------|---------|---------|-----------------|
| fast-glob | 3.x | File discovery | Fastest glob implementation for Node.js -- essential when scanning entire repositories. Async directory traversal gives 15% speedup over streaming for medium/large repos. Used to discover project files by pattern (e.g., `**/*.ts`, `**/package.json`, `**/.eslintrc*`). |
| simple-git | 3.32.x | Git history analysis | 12M weekly downloads, active maintenance. The project needs to analyze commit messages, branch naming, contributor patterns, and file change frequency. `simple-git` provides `.log()`, `.branch()`, `.diff()` without shelling out to git manually. |
| js-yaml | 4.x | YAML parsing | Industry standard for parsing YAML configs (docker-compose, GitHub Actions, CI configs). Needed to detect project conventions from existing config files. |
| smol-toml | 1.x | TOML parsing | Lightweight, spec-compliant TOML 1.0 parser. Needed for Rust/Python projects using `Cargo.toml` / `pyproject.toml`. Prefer over `toml` (v0.4 spec only) or `@iarna/toml` (less maintained). |

### Schema and Validation

| Library | Version | Purpose | Why Recommended |
|---------|---------|---------|-----------------|
| Zod | 4.x | Schema validation | TypeScript-first validation with static type inference. 6.5x faster object validation vs v3. Use Zod to define and validate generated config schemas (CLAUDE.md structure, agent configs, hook definitions). Ensures generated output is always well-formed. Use `zod/mini` (10KB) for the CLI binary to minimize size. |

### Output and UX

| Library | Version | Purpose | Why Recommended |
|---------|---------|---------|-----------------|
| picocolors | 1.x | Terminal colors | 2x faster than chalk, zero dependencies, 6KB total. CLI tools should be fast -- no reason to pay chalk's 44KB cost for basic color output. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| tsx | Dev-time execution | Run TypeScript directly during development without build step. Use `tsx watch` for rapid iteration. |
| eslint + @typescript-eslint | Linting | Standard TypeScript linting. Use flat config format (eslint.config.ts). |
| prettier | Formatting | Consistent code style. Configure once, forget. |
| changesets | Versioning | Manages changelogs and semver for open-source npm packages. The project is explicitly open source. |

## Installation

```bash
# Core
npm install commander @clack/prompts fast-glob simple-git js-yaml smol-toml zod picocolors

# Dev dependencies
npm install -D typescript tsup vitest tsx eslint @typescript-eslint/eslint-plugin @typescript-eslint/parser prettier @changesets/cli

# Type definitions
npm install -D @types/js-yaml @types/node
```

## Project Configuration

```json
// package.json (key fields)
{
  "type": "module",
  "bin": {
    "claude-a-repo": "./dist/cli.js"
  },
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "engines": {
    "node": ">=20"
  }
}
```

```typescript
// tsup.config.ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/cli.ts', 'src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  target: 'node20',
  banner: {
    js: '#!/usr/bin/env node'  // only for cli.ts entry
  }
});
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Commander 14 | Oclif 4 | Only if you need a plugin ecosystem where third parties extend the CLI. This project is self-contained -- plugins add complexity without benefit. |
| Commander 14 | Yargs 17 | Only if you need highly complex argument parsing with deep nesting. Commander's subcommand model is cleaner for this project's `scan`/`generate`/`refresh` pattern. |
| Commander 14 | Citty | Only if building in the UnJS ecosystem (Nuxt, Nitro). Smaller community, fewer examples, less battle-tested. |
| @clack/prompts | Inquirer 12 | Only if you need dozens of prompt types (editor, autocomplete, tree). Clack covers this project's needs (confirm, select, multiselect, text) with better UX. |
| @clack/prompts | Enquirer | Only if you are already using it. Enquirer maintenance has slowed; clack is the modern successor. |
| tsup | unbuild | Only if building Nuxt ecosystem packages. Unbuild's "stubbing" is useful for monorepo library dev but unnecessary for a standalone CLI. |
| tsup | tsdown | Newer alternative from the Vite ecosystem. Not yet mature enough (fewer users, less documentation). Watch for 2026/2027. |
| Vitest 4 | Jest 30 | Only if your team has heavy Jest investment. Vitest is faster, has native TS/ESM, and is the modern default. |
| fast-glob | Node.js fs.glob | Only when targeting Node.js 22+ exclusively and pattern complexity is low. `fs.glob` is new and less battle-tested. |
| Zod 4 | Zod 3 | No reason to use v3. Zod 4 is 6.5x faster and has the mini variant for smaller bundles. |
| picocolors | chalk 5 | Only if you need complex nested styling (chalk's template literal tags). This project only needs basic status colors. |
| simple-git | isomorphic-git | Only if you need git operations without a system git binary. `isomorphic-git` is heavier and slower but works in environments without git installed. For a dev tool, git is always available. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Oclif | 135ms startup, ~30 dependencies, plugin system overhead. Designed for large enterprise CLIs (Heroku, Salesforce). Massive overkill for a repo-scanning tool. | Commander 14 |
| Vorpal | Abandoned/unmaintained. Last release years ago. | Commander 14 |
| chalk | 44KB, slower than picocolors, pure ESM since v5 which caused breaking changes across the ecosystem. | picocolors |
| Inquirer (legacy v9-) | The old callback-based API is deprecated. The new @inquirer/prompts is fine but clack has better UX for this use case. | @clack/prompts |
| nodegit | Native C++ bindings cause installation failures across platforms. Constant build issues on Windows. | simple-git |
| globby | Wrapper around fast-glob that adds 10-20% overhead. Use fast-glob directly. | fast-glob |
| `toml` npm package | Only supports TOML v0.4 spec. Many modern TOML files use v1.0 features. | smol-toml |
| webpack / rollup | CLI tools do not need code splitting, tree shaking, or asset bundling. tsup handles everything needed. | tsup |
| Jest | Requires transform configuration for TypeScript and ESM. Vitest works out of the box. | Vitest 4 |
| Yargs | 7 dependencies, slower startup (48ms vs 25ms), more verbose API for simple subcommand patterns. | Commander 14 |

## Stack Patterns by Variant

**If adding AST-level code analysis later (e.g., detecting React vs Vue components, parsing function signatures):**
- Add `@swc/core` for fast TypeScript/JavaScript parsing
- Or `oxc-parser` for even faster Rust-based parsing
- Do NOT add `@typescript-eslint/typescript-estree` unless you need full type information -- it requires a full TypeScript program which is slow

**If the CLI needs to work as an npx one-shot command:**
- Keep total dependency count low (current stack is ~15 deps total)
- Use `zod/mini` instead of full Zod
- Consider inlining picocolors (it is tiny enough)

**If adding MCP server integration (Atlassian/Jira per PROJECT.md):**
- Add `@modelcontextprotocol/sdk` for MCP client capabilities
- This is a runtime integration, not a build dependency
- Keep it optional -- not all users will have MCP servers configured

**If scanning very large monorepos (>10,000 files):**
- Use fast-glob's `stream` API instead of `async` to reduce memory
- Add `p-limit` for concurrent file reading with backpressure
- Consider `worker_threads` for CPU-intensive analysis (schema parsing, git log analysis)

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| Commander 14.x | Node.js >= 20 | Dropped Node 18 support in v14 |
| TypeScript 5.8+ | Node.js >= 18 | Use `--erasableSyntaxOnly` for direct `node` execution |
| tsup 8.5.x | TypeScript 5.x, Node.js >= 18 | Powered by esbuild |
| Vitest 4.x | TypeScript 5.x, Node.js >= 20 | Uses Oxc for transforms |
| Zod 4.x | TypeScript >= 5.0 | Use `zod/mini` for smaller bundle |
| simple-git 3.x | Node.js >= 11, git CLI required | git must be on PATH |
| @clack/prompts 1.1.x | Node.js >= 16 | No native dependency issues |

## Sources

- [Commander.js npm](https://www.npmjs.com/package/commander) -- v14.0.3, 117K dependents, zero dependencies -- HIGH confidence
- [Commander.js GitHub releases](https://github.com/tj/commander.js/releases) -- version verified -- HIGH confidence
- [@clack/prompts npm](https://www.npmjs.com/package/@clack/prompts) -- v1.1.0, 4.5K dependents -- HIGH confidence
- [Clack official site](https://www.clack.cc/) -- feature verification -- HIGH confidence
- [tsup npm](https://www.npmjs.com/package/tsup) -- v8.5.1, esbuild-powered -- HIGH confidence
- [tsup docs](https://tsup.egoist.dev/) -- configuration patterns -- HIGH confidence
- [Vitest official](https://vitest.dev/) -- v4.0.18, Oxc-powered transforms -- HIGH confidence
- [Zod official](https://zod.dev/) -- v4.x, 6.5x performance improvement, mini variant -- HIGH confidence
- [Zod v4 release notes](https://zod.dev/v4) -- new features verified -- HIGH confidence
- [fast-glob GitHub](https://github.com/mrmlnc/fast-glob) -- async performance data -- HIGH confidence
- [simple-git npm](https://www.npmjs.com/package/simple-git) -- v3.32.3, 12M weekly downloads -- HIGH confidence
- [picocolors GitHub](https://github.com/alexeyraspopov/picocolors) -- benchmark data, 2x faster than chalk -- HIGH confidence
- [TypeScript 5.8 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-5-8/) -- feature verification -- HIGH confidence
- [TypeScript 5.9 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-5-9/) -- roadmap context -- HIGH confidence
- [CLI framework comparison](https://www.grizzlypeaksoftware.com/library/cli-framework-comparison-commander-vs-yargs-vs-oclif-utxlf9v9) -- startup time benchmarks -- MEDIUM confidence
- [npm-compare Commander vs Oclif vs Yargs](https://npm-compare.com/commander,oclif,vorpal,yargs) -- download/dependency comparison -- MEDIUM confidence

---
*Stack research for: CLI codebase analyzer and Claude Code configuration generator*
*Researched: 2026-03-06*
