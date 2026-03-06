---
name: init-project
description: Scan the current repo and generate Claude Code configurations
disable-model-invocation: true
argument-hint: [--dry-run]
---

Run the SkillTrees scanner on the current repository to auto-detect its stack, conventions, and structure, then generate tailored Claude Code configurations.

## What it does

1. **Stack Detection** - Identifies language, framework, runtime, package manager, build/test commands, and dependencies from marker files
2. **Git Convention Scanning** - Analyzes commit messages and branch naming patterns from git history (filtering bots, weighting recent commits)
3. **Code Convention Detection** - Detects indentation, quotes, naming styles, and import patterns
4. **Structure Mapping** - Maps file structure with semantic annotations of directory purposes
5. **Pattern Analysis** - Identifies recurring code patterns, partial implementations, and suggests adoption or cleanup
6. **Configuration Generation** - Produces CLAUDE.md, permissions, skills, and agent configs tailored to the scanned project

## Usage

```
node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" scan --cwd . $ARGUMENTS
```

Follow the interactive prompts to confirm or edit each detection category. Use `--dry-run` to preview what would be generated without writing any files.
