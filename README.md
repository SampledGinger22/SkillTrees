# SkillTrees

Auto-detect stack, conventions, and structure from any repo to generate [Claude Code](https://docs.anthropic.com/en/docs/claude-code) configurations.

SkillTrees scans your codebase and produces a tailored `CLAUDE.md`, settings, skills, agents, and MCP configs — so Claude Code understands your project from day one.

## Requirements

- Node.js 20+

## Install

```bash
npm install -g skilltrees
```

## Usage

```bash
# Full interactive setup — scan, discuss preferences, generate config
skilltrees init

# Re-scan and regenerate without the discussion prompts
skilltrees refresh

# Show current scan status and generated files
skilltrees status

# View the decision journal for audit trail
skilltrees journal
```

## What It Generates

- **CLAUDE.md** — project-aware instructions for Claude Code
- **Settings** — `settings.json` with permissions and trust levels
- **Skills** — task-specific slash commands (review PR, fix bug, add feature, etc.)
- **Agents** — specialized agent configs (QA, security, TPM, etc.)
- **MCP config** — integration server definitions
- **Deep analysis maps** — schema, dependency, workflow, and purity maps

## Development

```bash
git clone https://github.com/your-org/skilltrees.git
cd skilltrees
npm install
npm run build
npm run test:run
```

### Scripts

| Command                 | Description                    |
| ----------------------- | ------------------------------ |
| `npm run build`         | Build with tsup                |
| `npm run dev`           | Watch mode with tsx            |
| `npm run test`          | Run tests in watch mode        |
| `npm run test:run`      | Run tests once                 |
| `npm run test:coverage` | Run tests with coverage        |
| `npm run lint`          | Lint with ESLint               |
| `npm run format:check`  | Check formatting with Prettier |

## License

ISC
