# Phase 6: Integrations & MCP - Research

**Researched:** 2026-03-13
**Domain:** MCP server configuration, Git platform integration, PR feedback automation, wave-based parallelism
**Confidence:** HIGH

## Summary

Phase 6 adds three major capabilities to SkillTrees: (1) MCP server discovery, configuration, and connection testing integrated into the `skilltrees scan` flow, (2) a platform-agnostic PR feedback monitoring agent that autonomously addresses reviewer comments, and (3) instruction-driven wave-based parallelism via dependency graph documentation. All three generate artifacts (config files, skills, agents, reference docs) using the established generator pattern.

The MCP configuration landscape in Claude Code is well-documented. MCP servers are configured in `.mcp.json` (project-scoped, version-controlled) with `settings.json` controlling approval (`enableAllProjectMcpServers`). The tool needs to generate both files. The PR feedback agent is implemented as a Claude Code hook (fires on `PostToolUse` matching `Bash` with git push commands) plus a generated agent/skill that polls for review completion before acting. Wave parallelism is documentation-only: generated skills and agents include instructions about task independence and dependency ordering.

**Primary recommendation:** Structure implementation around five workstreams: (1) discussion category + detection for integrations, (2) MCP config generation in `.mcp.json` + settings.json extensions, (3) connection testing and retry logic, (4) PR feedback agent (hook + skill + agent), (5) wave parallelism instructions in generated artifacts.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- MCP setup is part of the main init flow during `skilltrees scan`, after discussion, before file generation -- no separate command
- Scaffold + prompt pattern: tool generates config scaffolding, prompts user with step-by-step instructions for manual credential entry, user gets option of interactive entry or manual fill-in
- Always prompt for ticketing system even if no Jira references detected
- Always prompt for integrations even with zero auto-detected integrations
- Broad platform support: detect and scaffold for whatever Git platform is in use (GitHub, GitLab, Bitbucket, etc.)
- Connection testing with retry: on failure retry prompt, auto-correct syntax issues if possible, inform user on continued failure
- Re-run: leave existing MCP configs untouched, but include them in generated reference files for agent/skill awareness
- Online research for unknown MCP servers: actively researches how to connect, generates config from findings
- PR feedback agent responds to any reviewer (human, CodeRabbit, AI tools), not CodeRabbit-specific
- Fully autonomous 3-round cycle with explicit commit messages, no user approval needed within rounds
- Polls API for review completion, detects reviewer done before acting, avoids partial feedback
- Triggered on git push via Claude Code hook
- Manual trigger available for single-round cleanup
- Comments on PR on failure after max retries (no local summary files)
- Curated list of known MCP servers, flat list relevance-ordered
- User can add custom entries with online research for config generation
- Instruction-driven wave parallelism (no custom task runner), dependency graph from scan, Claude's native concurrency, per-agent output with rollup summary

### Claude's Discretion
- Exact MCP server curated list composition and ordering
- Polling interval and backoff strategy for review completion detection
- Hook configuration details for git push trigger
- Dependency graph format and where it's stored in generated output
- How online research for unknown MCP servers is implemented (web search, doc fetching)
- Internal prompt structure for the PR feedback agent
- How wave parallelism instructions are worded in skills/agents
- Connection test implementation per platform (what constitutes a successful test)

### Deferred Ideas (OUT OF SCOPE)
- AST-level code parsing for deeper component detection (ADV-01) -- v2
- Monorepo per-workspace scanning and generation (ADV-02) -- v2
- Cross-service dependency mapping for microservice architectures (ADV-03) -- v2
- Configurable skill prefix (let users choose instead of /st:) -- future enhancement
- Pre-commit hook enforcement for atomic commits -- future enhancement
- Auto-updating MCP server templates from a registry -- future enhancement
- Multi-PR monitoring (watching several PRs simultaneously) -- future enhancement
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| MCP-01 | Tool detects which MCP servers would be useful based on scan results | Git remote detection from walkthrough, Jira refs from discussion.conventions.ticketWorkflow, TECH_ENTRIES pattern for extensible detection |
| MCP-02 | Tool suggests additional MCP servers based on project type and workflow | Curated MCP_SERVER_ENTRIES list with detect/suggest pairs, always-prompt pattern |
| MCP-03 | Tool walks user through connecting each MCP server | Discussion category pattern (askIntegrations), @clack/prompts interactive flow |
| MCP-04 | Tool generates MCP server configs in .mcp.json and settings.json | `.mcp.json` for server definitions, `settings.json` for `enableAllProjectMcpServers` |
| MCP-05 | Tool tests each MCP connection to verify it works | `claude mcp list` or platform-specific API calls for validation |
| INTG-01 | Tool auto-detects GitHub remote and configures GitHub MCP server connection | Git remote URL parsing, GitHub MCP server at `https://api.githubcopilot.com/mcp/` |
| INTG-02 | Tool detects Jira project references and configures Atlassian MCP server connection | Discussion ticket workflow, Atlassian MCP at `https://mcp.atlassian.com/v1/mcp` |
| INTG-03 | Tool generates skills that use Jira MCP to read/update tickets | Extend existing create-pr, document-changes skills with MCP tool references |
| INTG-04 | Tool generates skills that use GitHub MCP to create branches, open PRs, respond to reviews | Extend create-pr skill Submit phase, add MCP tool references conditionally |
| INTG-05 | Tool deploys background agent that monitors PRs for review comments | Claude Code hooks (PostToolUse on Bash git push), generated pr-feedback agent |
| INTG-06 | PR feedback agent auto-addresses feedback until resolved or drops | 3-round autonomous cycle in generated agent instructions, poll-then-act pattern |
| INTG-07 | PR feedback agent has circuit breaker (max retries, timeout, exponential backoff) | Hook + agent config with explicit retry count, backoff timing, PR comment on failure |
| OPS-01 | Wave-based parallel execution via dependency graphs | Instruction-driven: dependency graph in generated docs, parallelism instructions in skills/agents |
</phase_requirements>

## Standard Stack

### Core (already in project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @clack/prompts | ^1.1.0 | Interactive prompts for MCP setup flow | Already used for all discussion categories |
| commander | ^14.0.0 | CLI framework | Already the project CLI |
| simple-git | ^3.32.0 | Git remote detection for platform identification | Already used by git convention scanner |
| zod | ^3.24.0 | Schema validation for MCP config and integration answers | Already used throughout |

### No New Dependencies
This phase adds no new npm dependencies. All functionality is implemented through:
- Existing prompt libraries (@clack/prompts) for the integration discussion
- Existing file I/O (node:fs) for `.mcp.json` generation
- Generated markdown/JSON configs (not runtime code)
- Claude Code's native hook system for the PR feedback trigger

## Architecture Patterns

### Recommended New File Structure
```
src/
  prompts/
    discussion/
      categories/
        integrations.ts         # New discussion category (MCP-03)
  output/
    generators/
      mcp-json.ts               # .mcp.json generator (MCP-04)
      settings-json.ts          # Extend with enableAllProjectMcpServers
      integrations/
        detection.ts            # MCP server auto-detection (MCP-01, INTG-01, INTG-02)
        curated-list.ts         # Known MCP server templates (MCP-02)
        connection-test.ts      # Connection verification (MCP-05)
        research.ts             # Online research for unknown servers
      skills/
        create-pr.ts            # Extend with MCP tool refs (INTG-04)
        review-pr.ts            # Extend with MCP tool refs
      agents/
        pr-feedback.ts          # New PR feedback agent (INTG-05, INTG-06, INTG-07)
        tools.ts                # Extend with MCP tool names
      reference-docs.ts         # Extend with integrations/ subdirectory
      hooks-config.ts           # Git push hook generator
      wave-parallelism.ts       # Dependency graph + parallelism docs (OPS-01)
  shared/
    types.ts                    # Extend with integration types
  state/
    types.ts                    # Extend PersistedState with mcpServers
```

### Pattern 1: Discussion Category for Integrations
**What:** New `integrations` category following the established discussion pattern
**When to use:** During `skilltrees scan`, after existing discussion categories, before file generation

```typescript
// Follows exact pattern from src/prompts/discussion/categories/workflow.ts
export interface IntegrationAnswers {
  gitPlatform: 'github' | 'gitlab' | 'bitbucket' | 'azure-devops' | 'other' | 'none';
  gitPlatformUrl?: string;
  ticketingSystem: 'jira' | 'linear' | 'shortcut' | 'github-issues' | 'gitlab-issues' | 'other' | 'none';
  ticketingUrl?: string;
  reviewTools: string[];    // CodeRabbit, Codacy, SonarQube, etc.
  additionalMcpServers: string[];  // User-specified custom servers
  prFeedbackEnabled: boolean;
}

export async function askIntegrations(
  walkthrough: WalkthroughResult,
): Promise<IntegrationAnswers> {
  // Auto-detect git platform from remote URL
  // Always prompt for ticketing system
  // Always prompt for additional integrations
  // Ask about PR feedback agent opt-in
}
```

### Pattern 2: MCP Server Detection (TECH_ENTRIES pattern)
**What:** Extensible detection using the established detect/template pair pattern
**When to use:** For auto-detecting which MCP servers are useful

```typescript
// Follows TECH_ENTRIES pattern from src/output/generators/best-practices/index.ts
interface McpServerEntry {
  name: string;
  description: string;
  detect: (walkthrough: WalkthroughResult, integration: IntegrationAnswers) => boolean;
  template: (integration: IntegrationAnswers) => McpServerConfig;
  testCommand?: string;  // CLI command to verify connection
}

interface McpServerConfig {
  type: 'http' | 'stdio';
  url?: string;           // for http type
  command?: string;       // for stdio type
  args?: string[];
  env?: Record<string, string>;
  headers?: Record<string, string>;
}

const MCP_SERVER_ENTRIES: Record<string, McpServerEntry> = {
  github: {
    name: 'GitHub',
    description: 'GitHub repository operations, PRs, issues',
    detect: (wt, intg) => intg.gitPlatform === 'github',
    template: () => ({
      type: 'http',
      url: 'https://api.githubcopilot.com/mcp/',
    }),
  },
  atlassian: {
    name: 'Atlassian (Jira + Confluence)',
    description: 'Jira ticket management and Confluence documentation',
    detect: (_, intg) => intg.ticketingSystem === 'jira',
    template: () => ({
      type: 'http',
      url: 'https://mcp.atlassian.com/v1/mcp',
    }),
  },
  // ... more entries
};
```

### Pattern 3: .mcp.json Generation
**What:** Generate project-scoped MCP config file separate from settings.json
**When to use:** For MCP server definitions (settings.json only gets enableAllProjectMcpServers)

```typescript
// CRITICAL: MCP servers go in .mcp.json, NOT in settings.json
// settings.json gets enableAllProjectMcpServers: true
export function generateMcpJson(
  servers: Record<string, McpServerConfig>,
  existingMcpJson: string | null,
): string {
  // Merge with existing .mcp.json if present (re-run safety)
  // Use same key-level merge pattern as mergeSettingsJson
  const existing = existingMcpJson ? JSON.parse(existingMcpJson) : {};
  const merged = { ...existing, mcpServers: { ...existing.mcpServers } };

  for (const [name, config] of Object.entries(servers)) {
    // Only add if not already present (re-run: leave existing untouched)
    if (!merged.mcpServers[name]) {
      merged.mcpServers[name] = config;
    }
  }

  return JSON.stringify(merged, null, 2);
}
```

### Pattern 4: Claude Code Hooks for PR Feedback Trigger
**What:** Generate hook configuration in settings.json for git push trigger
**When to use:** When PR feedback agent is enabled

```typescript
// Hooks go into .claude/settings.json under the "hooks" key
// PostToolUse fires after the Bash tool completes, matcher for git push
export function generatePrFeedbackHook(): Record<string, unknown> {
  return {
    PostToolUse: [
      {
        matcher: 'Bash',
        hooks: [
          {
            type: 'agent',
            prompt: `You are the PR feedback monitoring agent. Check if a git push just happened by examining the tool_input.command. If it contains "git push", start the PR feedback monitoring loop:

1. Wait for reviewers to finish (poll PR review status via MCP)
2. For each round (max 3):
   a. Read all unresolved review comments
   b. Implement fixes for each comment
   c. Commit with descriptive message explaining changes
   d. Push the fixes
   e. Wait for new reviews
3. If issues remain after 3 rounds, comment on the PR listing unresolved items

If the command does not contain "git push", exit immediately.`,
            timeout: 600,
          },
        ],
        description: 'PR feedback monitoring agent - auto-addresses review comments after push',
      },
    ],
  };
}
```

### Pattern 5: Extending settings.json Generator
**What:** Add MCP approval settings and hooks to the existing generateSettingsJson function
**When to use:** When MCP servers are configured

```typescript
// Extend the existing settingsObj in generateSettingsJson
// Add enableAllProjectMcpServers alongside permissions
const settingsObj: Record<string, unknown> = {
  permissions: { allow, deny },
  // New: auto-approve project MCP servers
  enableAllProjectMcpServers: true,
  // New: hooks for PR feedback (if enabled)
  ...(prFeedbackEnabled && { hooks: generatePrFeedbackHook() }),
};
```

### Pattern 6: Wave Parallelism Documentation
**What:** Generate dependency graph and parallelism instructions into existing artifacts
**When to use:** For OPS-01 requirement

```typescript
// No infrastructure needed -- this is instruction-driven
// Add to reference docs: .claude/docs/parallelism/dependency-graph.md
// Add to agent configs: instructions about when tasks are independent
// Add to skill files: notes about which phases can run in parallel
```

### Anti-Patterns to Avoid
- **MCP servers in settings.json:** MCP server definitions go in `.mcp.json`, NOT `.claude/settings.json`. settings.json only controls approval policies
- **CodeRabbit-specific logic:** The PR feedback agent must be reviewer-agnostic, handling human reviewers, CodeRabbit, Codacy, SonarQube, etc.
- **Custom task runner for parallelism:** OPS-01 is instruction-driven. Do NOT build a task execution engine
- **Modifying existing MCP configs on re-run:** Existing `.mcp.json` entries must be preserved. Only add new entries
- **Hardcoded credentials in config:** Use `${VAR}` environment variable syntax in `.mcp.json`, never literal tokens
- **Blocking init flow on connection test failure:** Connection test failures should inform the user and allow retry/skip, never abort the entire scan

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| MCP config format | Custom config schema | `.mcp.json` standard format | Claude Code has a specific expected format |
| Git push detection | Custom git hooks / file watchers | Claude Code PostToolUse hook with Bash matcher | Built-in lifecycle hook, no external infrastructure |
| PR feedback automation | Custom polling daemon | Claude Code agent-type hook (type: "agent") | Spawns subagent with tool access, handles timeout natively |
| Connection testing | HTTP client / custom test harness | `claude mcp list` CLI output or platform API via MCP tools | Already built into Claude Code |
| Parallel task execution | Custom task runner / job queue | Instruction-driven parallelism in generated docs | Decision: no custom concurrency infrastructure |
| OAuth for MCP servers | Custom OAuth flow | Claude Code `/mcp` command for OAuth auth | Built-in OAuth support with browser flow |

**Key insight:** This phase generates configuration and documentation, not runtime infrastructure. Claude Code's hook system and agent spawning handle all the runtime execution.

## Common Pitfalls

### Pitfall 1: MCP Config in Wrong File
**What goes wrong:** Putting `mcpServers` in `.claude/settings.json` instead of `.mcp.json`
**Why it happens:** Older docs and examples sometimes show mcpServers in settings.json
**How to avoid:** Always generate `.mcp.json` for server definitions, `settings.json` only for `enableAllProjectMcpServers` and hooks
**Warning signs:** Claude Code not detecting configured MCP servers

### Pitfall 2: Acting on Partial Reviews
**What goes wrong:** PR feedback agent starts fixing issues before CodeRabbit/reviewers finish their pass
**Why it happens:** Review tools post comments incrementally, not all at once
**How to avoid:** Agent must poll for review completion signal (all reviewers have submitted, CI checks complete) before acting. Include explicit wait-for-completion instruction in agent prompt
**Warning signs:** Agent making commits while reviews are still in progress, causing reviewer confusion

### Pitfall 3: Infinite Feedback Loop
**What goes wrong:** Agent's fixes trigger new reviews, which trigger more fixes, forever
**Why it happens:** No round counter or circuit breaker
**How to avoid:** Hard limit of 3 rounds in the agent instructions. After 3 rounds, comment on PR with remaining issues. The `stop_hook_active` field should also be checked
**Warning signs:** Agent making 10+ commits on a single PR

### Pitfall 4: Clobbering Manual MCP Configs on Re-run
**What goes wrong:** User manually configured an MCP server, re-run overwrites it
**Why it happens:** Generator writes fresh `.mcp.json` without checking existing entries
**How to avoid:** Read existing `.mcp.json` first, only add entries for servers not already present. Use same merge pattern as `mergeSettingsJson()`
**Warning signs:** User reports lost MCP configuration after re-running scan

### Pitfall 5: Windows MCP Server Path Issues
**What goes wrong:** `npx` commands fail on native Windows (not WSL)
**Why it happens:** Windows cannot directly execute `npx` -- needs `cmd /c` wrapper
**How to avoid:** Detect platform and wrap stdio commands: `cmd /c npx -y @package` on Windows
**Warning signs:** "Connection closed" errors on Windows

### Pitfall 6: Breaking Existing settings.json Structure
**What goes wrong:** Adding new keys to settings.json disrupts existing permissions or hooks
**Why it happens:** Generator overwrites the entire file instead of merging
**How to avoid:** `mergeSettingsJson()` already handles key-level merge. New keys (`enableAllProjectMcpServers`, `hooks`) added alongside existing `permissions` key, not replacing it
**Warning signs:** User's custom permission rules disappearing after scan

### Pitfall 7: Environment Variable Placeholders Without Guidance
**What goes wrong:** Generated `.mcp.json` has `${GITHUB_TOKEN}` but user doesn't know to set it
**Why it happens:** Config generated but no instructions provided
**How to avoid:** Generate companion reference doc `.claude/docs/integrations/setup.md` with exact env var names and where to get tokens. Also prompt user during interactive flow
**Warning signs:** All MCP connection tests fail because env vars are unset

## Code Examples

### MCP Server Config (.mcp.json format)
```json
{
  "mcpServers": {
    "github": {
      "type": "http",
      "url": "https://api.githubcopilot.com/mcp/"
    },
    "atlassian": {
      "type": "http",
      "url": "https://mcp.atlassian.com/v1/mcp"
    },
    "sentry": {
      "type": "http",
      "url": "https://mcp.sentry.dev/mcp"
    },
    "postgres": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@bytebase/dbhub", "--dsn", "${DATABASE_URL}"],
      "env": {
        "DATABASE_URL": "${DATABASE_URL}"
      }
    }
  }
}
```

### Settings.json Extension (enableAllProjectMcpServers + hooks)
```json
{
  "permissions": {
    "allow": ["...existing..."],
    "deny": ["...existing..."]
  },
  "enableAllProjectMcpServers": true,
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "agent",
            "prompt": "Check if a git push just happened...",
            "timeout": 600
          }
        ],
        "description": "PR feedback monitoring agent"
      }
    ]
  }
}
```

### Discussion Category Pattern (following existing conventions.ts)
```typescript
import * as p from '@clack/prompts';
import { handleCancel } from '../../shared.js';
import type { WalkthroughResult } from '../../walkthrough.js';

export interface IntegrationAnswers {
  gitPlatform: string;
  ticketingSystem: string;
  ticketingUrl: string;
  reviewTools: string[];
  additionalServers: string[];
  prFeedbackEnabled: boolean;
}

export async function askIntegrations(
  walkthrough: WalkthroughResult,
): Promise<IntegrationAnswers> {
  p.log.step('Integration Setup');

  // Auto-detect git platform from remote URL
  const detectedPlatform = detectGitPlatform(walkthrough);
  // ... prompts following @clack/prompts pattern
}
```

### Extending DiscussionResult Type
```typescript
// In src/prompts/discussion/types.ts
export interface DiscussionResult {
  workflow: WorkflowAnswers;
  conventions: ConventionAnswers;
  autonomy: AutonomyAnswers;
  tribal: TribalAnswers;
  compliance: ComplianceAnswers;
  integrations?: IntegrationAnswers;  // Optional for backward compat
}

export type DiscussionCategory =
  | 'workflow' | 'conventions' | 'autonomy' | 'tribal' | 'compliance'
  | 'integrations';
```

### Extending PersistedState
```typescript
// In src/state/types.ts
export interface PersistedState {
  // ... existing fields
  mcpServers?: Record<string, McpServerConfig>;
  integrationAnswers?: IntegrationAnswers;
  generatedMcpJson?: boolean;
}
```

### Curated MCP Server List (Relevance-ordered)
```typescript
// Top of list: Git platform + review tools (power the PR feedback loop)
// Then: ticketing, database, monitoring, communication
const CURATED_SERVERS: McpServerEntry[] = [
  // Tier 1: Git platforms (powers PR feedback agent)
  { name: 'github', description: 'GitHub repos, PRs, issues, reviews', type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
  { name: 'gitlab', description: 'GitLab repos, MRs, issues', type: 'http', url: 'https://gitlab.com/-/mcp' },

  // Tier 2: Ticketing systems
  { name: 'atlassian', description: 'Jira + Confluence', type: 'http', url: 'https://mcp.atlassian.com/v1/mcp' },
  { name: 'linear', description: 'Linear issue tracking', type: 'http', url: 'https://mcp.linear.app/mcp' },

  // Tier 3: Monitoring & quality
  { name: 'sentry', description: 'Error monitoring', type: 'http', url: 'https://mcp.sentry.dev/mcp' },

  // Tier 4: Database
  { name: 'postgres', description: 'PostgreSQL database', type: 'stdio', command: 'npx', args: ['-y', '@bytebase/dbhub'] },

  // Tier 5: Communication
  { name: 'slack', description: 'Slack messaging', type: 'http', url: 'https://mcp.slack.com/mcp' },
];
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| MCP in settings.json | MCP in .mcp.json (project) or ~/.claude.json (user/local) | Claude Code v2.x (2025) | Config file is separate from settings |
| SSE transport | HTTP transport (streamable-http) | 2025 | SSE is deprecated, use HTTP for remote servers |
| Manual `claude mcp add` | Programmatic `.mcp.json` generation | Current | Can generate config files directly |
| Per-server OAuth setup | `/mcp` command for bulk OAuth | Current | Simpler auth flow for HTTP servers |
| No hook system | Full lifecycle hooks in settings.json | Claude Code 2025 | Enables PR feedback trigger without external infrastructure |
| agent-type hooks not available | agent-type hooks with tool access | Late 2025 | Enables multi-turn PR feedback verification |

**Key current facts:**
- `.mcp.json` supports `${VAR}` and `${VAR:-default}` environment variable expansion
- `enableAllProjectMcpServers: true` in settings.json auto-approves all `.mcp.json` servers
- Hook `type: "agent"` spawns a subagent with tool access, 60s default timeout (configurable)
- MCP Tool Search auto-enables when tools exceed 10% of context window
- GitHub MCP: `https://api.githubcopilot.com/mcp/` (HTTP transport, OAuth via `/mcp`)
- Atlassian MCP: `https://mcp.atlassian.com/v1/mcp` (HTTP transport, OAuth)

## Open Questions

1. **Exact Atlassian MCP server URL**
   - What we know: Official Atlassian MCP server exists at github.com/atlassian/atlassian-mcp-server
   - What's unclear: The exact production HTTP URL may vary; cloud vs data center deployments differ
   - Recommendation: Use the official remote URL if available, fall back to stdio with `npx -y @anthropic/atlassian-mcp` pattern. The curated list should include a note about verifying the URL

2. **GitLab and Bitbucket MCP server maturity**
   - What we know: GitHub MCP is the most mature. GitLab and Bitbucket have community servers
   - What's unclear: Whether official GitLab/Bitbucket remote MCP servers exist yet
   - Recommendation: Generate placeholder configs for non-GitHub platforms using the online research pattern. Flag as "may require manual verification"

3. **Review completion detection across platforms**
   - What we know: GitHub has clear review states (approved, changes_requested, pending). CodeRabbit posts a final summary comment
   - What's unclear: How to generically detect "all reviews complete" across all Git platforms and review tools
   - Recommendation: Agent should check for: (a) no pending reviews, (b) CI checks complete, (c) last review comment older than a configurable wait period (default 60s). Platform-specific heuristics in the agent prompt

4. **Online research implementation for unknown MCP servers**
   - What we know: User decision requires actively researching unknown servers
   - What's unclear: Whether to use WebSearch/WebFetch tools at runtime or maintain a larger curated database
   - Recommendation: At scan time, use Claude's web search capability (the agent running the scan can search). Generate a best-effort config and mark it as "unverified -- please test"

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^3.0.0 |
| Config file | vitest.config.ts |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MCP-01 | Auto-detect useful MCP servers from scan results | unit | `npx vitest run tests/output/generators/integrations/detection.test.ts -t "detection"` | Wave 0 |
| MCP-02 | Suggest additional MCP servers by project type | unit | `npx vitest run tests/output/generators/integrations/curated-list.test.ts` | Wave 0 |
| MCP-03 | Walk user through connecting MCP servers | unit | `npx vitest run tests/prompts/discussion/integrations.test.ts` | Wave 0 |
| MCP-04 | Generate MCP configs in .mcp.json | unit | `npx vitest run tests/output/generators/mcp-json.test.ts` | Wave 0 |
| MCP-05 | Test each MCP connection | unit | `npx vitest run tests/output/generators/integrations/connection-test.test.ts` | Wave 0 |
| INTG-01 | Auto-detect GitHub remote | unit | `npx vitest run tests/output/generators/integrations/detection.test.ts -t "github"` | Wave 0 |
| INTG-02 | Detect Jira references | unit | `npx vitest run tests/output/generators/integrations/detection.test.ts -t "jira"` | Wave 0 |
| INTG-03 | Generate skills with Jira MCP refs | unit | `npx vitest run tests/output/generators/skills/create-pr.test.ts -t "jira"` | Wave 0 |
| INTG-04 | Generate skills with GitHub MCP refs | unit | `npx vitest run tests/output/generators/skills/create-pr.test.ts -t "github"` | Wave 0 |
| INTG-05 | Deploy PR feedback agent hook + config | unit | `npx vitest run tests/output/generators/agents/pr-feedback.test.ts` | Wave 0 |
| INTG-06 | PR feedback agent 3-round cycle | unit | `npx vitest run tests/output/generators/agents/pr-feedback.test.ts -t "cycle"` | Wave 0 |
| INTG-07 | Circuit breaker config in agent | unit | `npx vitest run tests/output/generators/agents/pr-feedback.test.ts -t "circuit"` | Wave 0 |
| OPS-01 | Wave parallelism instructions generated | unit | `npx vitest run tests/output/generators/wave-parallelism.test.ts` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/prompts/discussion/integrations.test.ts` -- covers MCP-03
- [ ] `tests/output/generators/mcp-json.test.ts` -- covers MCP-04
- [ ] `tests/output/generators/integrations/detection.test.ts` -- covers MCP-01, INTG-01, INTG-02
- [ ] `tests/output/generators/integrations/curated-list.test.ts` -- covers MCP-02
- [ ] `tests/output/generators/integrations/connection-test.test.ts` -- covers MCP-05
- [ ] `tests/output/generators/agents/pr-feedback.test.ts` -- covers INTG-05, INTG-06, INTG-07
- [ ] `tests/output/generators/hooks-config.test.ts` -- covers hook generation
- [ ] `tests/output/generators/wave-parallelism.test.ts` -- covers OPS-01

## Sources

### Primary (HIGH confidence)
- [Claude Code MCP Documentation](https://code.claude.com/docs/en/mcp) -- `.mcp.json` format, scopes, environment variables, OAuth, managed config
- [Claude Code Settings Documentation](https://code.claude.com/docs/en/settings) -- `enableAllProjectMcpServers`, `enabledMcpjsonServers`, settings.json schema
- [Claude Code Hooks Guide](https://code.claude.com/docs/en/hooks-guide) -- Hook events, matchers, agent-type hooks, PostToolUse for git push detection
- Existing codebase: `src/output/generators/settings-json.ts`, `src/output/merge.ts`, `src/prompts/discussion/`, `src/output/generators/agents/`, `src/output/generators/skills/`

### Secondary (MEDIUM confidence)
- [GitHub MCP Server](https://api.githubcopilot.com/mcp/) -- Official GitHub MCP endpoint
- [Atlassian MCP Server](https://github.com/atlassian/atlassian-mcp-server) -- Official Atlassian server repo
- [Anthropic MCP Registry API](https://api.anthropic.com/mcp-registry/docs) -- Registry endpoint referenced in Claude Code docs

### Tertiary (LOW confidence)
- GitLab and Bitbucket MCP server URLs -- community servers, official remote URLs not yet verified
- Exact polling strategy for review completion detection -- no standard exists, needs empirical tuning
- Linear, Slack MCP server URLs -- derived from search results, may have changed

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies, all patterns from existing codebase
- Architecture: HIGH -- follows established generator, discussion, and merge patterns exactly
- MCP config format: HIGH -- verified from official Claude Code documentation
- Hook system: HIGH -- verified from official hooks guide with exact JSON schema
- PR feedback agent design: MEDIUM -- agent-type hooks verified, but review completion detection is platform-specific
- Wave parallelism: HIGH -- instruction-only approach is simple and well-scoped
- Curated MCP server URLs: MEDIUM -- GitHub and Atlassian verified, others need validation

**Research date:** 2026-03-13
**Valid until:** 2026-04-13 (MCP ecosystem evolving rapidly, re-verify URLs)
