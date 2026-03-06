# Pitfalls Research

**Domain:** CLI codebase analysis and AI assistant configuration generation
**Researched:** 2026-03-06
**Confidence:** HIGH (domain-specific issues verified across multiple sources)

## Critical Pitfalls

### Pitfall 1: CLAUDE.md Token Budget Explosion

**What goes wrong:**
Generated CLAUDE.md files balloon with project knowledge -- schema dumps, full file trees, convention docs, best practices -- and silently consume 30-50% of Claude Code's effective context window before the user types anything. Claude Code's system prompts, tool definitions, and MCP schemas already consume 30,000-40,000 tokens of the 200K window. A verbose CLAUDE.md pushes effective working context below the threshold where Claude can reason about code. Performance degrades noticeably around 147K-152K tokens total, well below the 200K advertised limit.

**Why it happens:**
The instinct is "more context = better results." Developers (and tools) dump everything they know into CLAUDE.md because it feels like giving Claude more knowledge. The "lost in the middle" problem means Claude pays less attention to information in the middle of long contexts, so more content can actually produce worse results.

**How to avoid:**
- Hard cap root CLAUDE.md at 200 lines / 2,000 tokens. This is the community consensus.
- Move specialized knowledge into skill files that load on-demand only when invoked.
- Use subdirectory CLAUDE.md files that only load when Claude touches files in that subtree.
- Store detailed maps (schema, file structure, workflows) as separate reference files that skills can read when needed, not inline in CLAUDE.md.
- Measure generated token count during the generation step and warn the user if it exceeds budget.

**Warning signs:**
- Generated CLAUDE.md exceeds 200 lines.
- Users report Claude "forgetting" instructions or seeming confused on fresh sessions.
- Compaction triggers unusually early in sessions.

**Phase to address:**
Phase 1 (Core Scanner + CLAUDE.md Generation). This is the foundational output -- getting the size right from day one prevents every downstream feature from fighting context limits.

---

### Pitfall 2: False Positive Stack Detection in Polyglot / Monorepo Projects

**What goes wrong:**
The scanner detects the wrong primary stack, misidentifies frameworks, or misses entire sub-projects. Common failures: detecting a Python requirements.txt from a build tool's vendored dependency, treating a docs/ site's package.json as the main application, identifying Jest config in a repo that actually uses Vitest, or missing a Go backend because the scanner prioritizes the first package.json it finds. In monorepos, the scanner may produce a single flat config when it should produce per-project configs.

**Why it happens:**
Stack detection via marker files (package.json, go.mod, requirements.txt, etc.) is inherently heuristic. Repos contain test fixtures, vendored code, generated code, documentation sites, and CI tooling that all have their own marker files. Without understanding project structure hierarchy, a flat file scan produces garbage.

**How to avoid:**
- Use a weighted, hierarchical detection strategy: root-level markers > nested markers. Distinguish primary application from supporting tooling.
- Cross-validate markers: a package.json alone doesn't mean Node.js if there's also a Cargo.toml at the root and the package.json is in docs/.
- Check actual source file counts per language, not just marker file presence.
- For monorepos, detect workspace configurations (Nx, Turborepo, Lerna, Cargo workspaces, Go workspaces) and generate per-project configs.
- Always present detected stack to the user for confirmation before generating configs.
- Include a "manual override" path for when auto-detection is wrong.

**Warning signs:**
- Scanner identifies more than 3-4 "primary" technologies for a single project.
- Generated configs reference frameworks the project doesn't actually use.
- Monorepo sub-projects get identical configs instead of project-specific ones.

**Phase to address:**
Phase 1 (Core Scanner). This must be robust before any downstream config generation can be trusted.

---

### Pitfall 3: Convention Detection That Misreads Git History

**What goes wrong:**
The tool infers commit message format, branch naming, PR conventions from git history, but the history contains mixed conventions (team changed standards mid-project), bot commits (Dependabot, Renovate, CI), merge commits with auto-generated messages, or a dominant contributor whose personal style doesn't match team standards. The tool then enforces a "convention" that was actually noise.

**Why it happens:**
Git history is messy real-world data. Statistical analysis of commit messages finds the most frequent pattern, but frequency doesn't equal intent. A Dependabot bot may have made 40% of commits. A team may have adopted Conventional Commits six months ago but has two years of old-style messages. Squash-merge repos have different message patterns than merge-commit repos.

**How to avoid:**
- Filter out known bot commits (Dependabot, Renovate, GitHub Actions, etc.) before analysis.
- Weight recent commits (last 3-6 months) much more heavily than older history.
- Look for explicit configuration files first (.commitlintrc, .czrc, branch protection rules) before falling back to history analysis.
- Detect convention transitions: if recent commits follow a different pattern than older ones, use the recent pattern.
- Always present inferred conventions to the user for confirmation/override -- this is already in the project requirements and is essential.
- Show confidence level: "Detected Conventional Commits format (87% of last 100 commits match)" vs "No clear convention detected."

**Warning signs:**
- Bot commits constitute more than 20% of analyzed history.
- Two or more competing patterns each have 30%+ representation.
- Inferred convention doesn't match any recent (last 30 days) commits.

**Phase to address:**
Phase 1 (Core Scanner) for detection logic. Phase 2 (Convention Enforcement) for the confirmation UX.

---

### Pitfall 4: Security Permissions That Are Either Dangerously Permissive or Uselessly Restrictive

**What goes wrong:**
Generated permission configs either auto-allow destructive operations (git push --force, rm -rf, curl to external URLs) making the tool a security liability, or they deny so aggressively that every useful operation requires manual approval, making Claude Code unusable for autonomous workflows. The project requirement says "never auto-allow destructive operations" but the line between "destructive" and "necessary" is context-dependent.

**Why it happens:**
Permission rules in Claude Code evaluate in deny > ask > allow order, with the first matching rule winning. Getting the granularity right requires understanding what operations the project's workflows actually need. A Python project needs pip install; a Rust project needs cargo build. Generic deny rules that block all network access break legitimate dependency installation.

**How to avoid:**
- Generate stack-aware permission defaults: allow build/test commands for the detected stack, deny known exfiltration vectors (curl, wget, nc, ssh) universally.
- Use "ask" mode for git push, docker run, and other operations that are sometimes needed but always risky -- not allow, not deny.
- Never allow: rm -rf on paths outside the project, git push --force, access to .env files, network tools (curl/wget/nc).
- Always allow: git status, git diff, ls, cat on project files, detected build commands (npm test, pytest, cargo test).
- Generate a clear permissions summary for the user to review, explaining what's allowed/denied and why.
- Include a "strict" and "balanced" mode so teams can choose their security posture.

**Warning signs:**
- Users can't run basic build/test commands without approval prompts.
- Generated config allows Bash commands without any restrictions.
- No deny rules for network access tools.

**Phase to address:**
Phase 1 (Permission Generation). Must ship with sane defaults from the start -- a permissive default that gets tightened later means users already ran with insecure configs.

---

### Pitfall 5: Codebase Maps That Go Stale Silently

**What goes wrong:**
Generated maps (file structure, database schema, workflow diagrams, semantic annotations) are accurate at generation time but become progressively wrong as the codebase evolves. New files appear unmapped. Deleted files are still referenced. Schema changes aren't reflected. The AI agents then make decisions based on outdated maps, producing incorrect code or referencing non-existent files.

**Why it happens:**
Maps are expensive to regenerate (they require scanning the full codebase). Hook-based auto-refresh sounds simple but is hard to get right: which file changes should trigger which map updates? A new migration file should update the schema map but not the file structure map. A renamed component should update the file map but not the schema map. Partial updates accumulate drift.

**How to avoid:**
- Design maps as append/patch operations, not full regeneration. Track what changed and update incrementally.
- Include a freshness timestamp and staleness indicator in every map file.
- Use git hooks (post-commit, post-merge, post-checkout) to trigger targeted map updates based on which files changed.
- Build a dependency graph between map types and file patterns: *.sql and migrations/ changes trigger schema map refresh; src/ changes trigger file structure refresh.
- Include a manual refresh command (e.g., `claude-a-repo refresh-maps`) for when hooks miss something.
- Add frontmatter metadata to map files with last-updated timestamp so agents can check freshness.

**Warning signs:**
- Agents reference files or functions that no longer exist.
- Schema map doesn't include recently added tables.
- File map shows directories that were renamed or deleted.
- Hook-based refresh runs on every save, consuming excessive resources.

**Phase to address:**
Phase 2 (Map Generation) for initial maps. Phase 3 (Auto-Refresh) for hook-based updates. Staleness detection should be built into map generation from the start.

---

### Pitfall 6: Background Agent Resource Exhaustion

**What goes wrong:**
The CodeRabbit monitoring agent polls too frequently, consuming API rate limits, token budgets, and CPU/memory. Multiple background agents (CR monitor, PR watcher, Jira sync) run simultaneously and compete for resources. The agent enters runaway loops when CodeRabbit takes a long time to review a large PR, burning tokens on repeated "still waiting" checks.

**Why it happens:**
AI agents consume resources based on LLM decisions, not predictable load patterns. Traditional capacity planning doesn't work. Polling-based architectures are inherently wasteful -- every poll requires context injection and API calls even when nothing changed. Without circuit breakers, a slow external service causes the agent to loop indefinitely.

**How to avoid:**
- Use webhooks instead of polling wherever possible. GitHub webhooks don't count against API rate limits and provide real-time notifications.
- When polling is necessary (e.g., checking CodeRabbit status), use exponential backoff with jitter starting at 30-second intervals, capped at 5-minute intervals.
- Implement per-agent token budgets and circuit breakers: if an agent has spent X tokens without meaningful progress, pause and notify the user.
- Never run more than 2-3 background agents simultaneously. Use a task queue with priority.
- Log every agent action with timestamps and token costs for auditability.
- Include a hard timeout: if CR hasn't responded in 30 minutes, stop polling and notify.

**Warning signs:**
- GitHub API rate limit (5,000 requests/hour for authenticated users) hits consistently.
- Claude Code sessions become slow when background agents are active.
- Token costs spike without corresponding productive output.
- Background agent logs show hundreds of "no change" poll results.

**Phase to address:**
Phase 4 (Background Agents / Integrations). Should not be attempted until the core tool is stable.

---

### Pitfall 7: Generating Agent Configs That Fight Each Other

**What goes wrong:**
Separate agent configs (support agent, TPM, principal engineer, tester, QA, security analyst, PR reviewer) give contradictory instructions. The security agent says "never use eval()"; the principal engineer agent says "use eval() for this dynamic config pattern." The TPM agent prioritizes speed; the QA agent demands comprehensive testing. When these agents operate on the same codebase in sequence, they undo each other's work or produce inconsistent results.

**Why it happens:**
Each agent is designed in isolation with its own goals and constraints. Real engineering teams resolve conflicts through discussion and judgment. AI agents don't have that meta-coordination layer -- they follow their instructions literally.

**How to avoid:**
- Define an explicit agent hierarchy: security agent's deny rules override all other agents. Principal engineer resolves technical conflicts. TPM manages sequencing but doesn't override technical decisions.
- Share a common "ground truth" config that all agents inherit from (the CLAUDE.md). Agent-specific configs only add to it, never contradict it.
- Use the adversarial review pattern intentionally: the reviewer agent's job is to find flaws, not to rewrite. It produces findings; the implementation agent decides how to address them.
- Test agent configs against each other: generate a synthetic scenario and run each agent's instructions through it to check for contradictions.
- Document conflict resolution rules in the generated CLAUDE.md.

**Warning signs:**
- Agent A reverts changes made by Agent B in the same session.
- PR reviews from the security agent conflict with implementation patterns from the engineer agent.
- Users report Claude "arguing with itself" across different skill invocations.

**Phase to address:**
Phase 3 (Agent Generation). Requires careful design of agent hierarchy before generating individual configs.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcoded stack detection rules (if/else chains) | Fast to implement for common stacks | Every new language/framework requires code changes; can't handle custom stacks | Never -- use a plugin/rule-based detection system from the start |
| Inline all knowledge in CLAUDE.md | Simple single-file output | Context budget explosion, can't update individual sections | MVP only, with a strict line limit |
| Skip user confirmation of detected conventions | Faster onboarding UX | Wrong conventions get enforced silently, user trust erodes | Never -- confirmation is essential for correctness |
| Polling-based integration monitoring | Works without webhook setup | Resource waste, rate limit exhaustion, latency | Only as fallback when webhooks aren't available |
| Full codebase re-scan for map updates | Always accurate | Slow on large repos (10+ seconds), blocks user workflow | Only for manual refresh command, never for auto-refresh hooks |
| String templates for config generation | Easy to read and modify | Brittle to changes in Claude Code's config format, no validation | MVP only, migrate to structured AST-based generation |

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Jira Cloud API | Ignoring the three independent rate limiting systems (points-based/hour, request/second, per-issue write limits) and treating 429 as a simple retry | Implement exponential backoff with jitter, respect Retry-After headers, cache stable data with ETags, use bulk operations for batch updates |
| Jira Cloud Auth | Using basic auth (username + password) which is deprecated | Use API tokens with email-based basic auth, or OAuth 2.0 for production integrations |
| GitHub API | Polling for PR status changes instead of using webhooks, burning through the 5,000 requests/hour limit | Register webhooks for PR events; use conditional requests (If-None-Match) when polling is unavoidable -- 304 responses don't count against rate limits |
| CodeRabbit | Assuming CR reviews appear immediately and polling aggressively for results | CR can take 5-15 minutes for large PRs; use long polling intervals (30s+) with exponential backoff, implement a hard timeout (30 min) |
| GitHub MCP | Assuming all GitHub operations are available through MCP without checking actual tool availability | Verify which MCP tools are registered and available before generating configs that depend on them |
| Atlassian MCP | Hardcoding Jira field names (e.g., "Story Points") that are custom fields with instance-specific IDs | Query available fields dynamically; let users map custom field names to semantic roles |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Full file tree scan on every init | Works fine on small repos | Use .gitignore-aware scanning, skip node_modules/vendor/build dirs, implement depth limits | Repos with 10,000+ files (30+ seconds scan time) |
| Reading every file to detect framework | Accurate but slow | Check marker files first (package.json, go.mod), only read source files when marker detection is ambiguous | Repos with 1,000+ source files |
| Storing complete file contents in maps | Rich context for agents | Store summaries and references, not full content; let agents read files on demand | Map files exceed 50KB, start consuming significant context budget |
| Scanning full git history for conventions | More data = better inference | Limit to last 200 commits or 6 months, whichever is smaller; filter bots first | Repos with 10,000+ commits (minutes of processing) |
| Regenerating all agent configs on any change | Always consistent | Track which config depends on which scan data; only regenerate affected configs | Projects with 5+ agent configs (regeneration takes 10+ seconds) |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Generated configs allow `curl`, `wget`, `nc` in Bash permissions | Data exfiltration: Claude could send code/secrets to external URLs | Always deny network tools by default; only allow specific URLs if needed |
| Scanner reads and includes .env file contents in maps | Secrets (API keys, database passwords) embedded in generated config files that get committed | Explicitly exclude .env, .env.*, credentials.*, *.pem, *.key from scanning; warn if secrets patterns are detected |
| Generated CLAUDE.md gets committed with internal architecture details | Proprietary system design exposed in public repos | Warn user before committing generated files; add .claude/ to .gitignore template |
| Permission config allows `git push --force` | Destructive operation could rewrite shared branch history | Always deny force-push; use ask-mode for regular push |
| Background agents store auth tokens in plain text config | Credential theft if config files are accessed | Use OS keychain or environment variables for sensitive credentials; never store tokens in .claude/ config files |
| Scanner follows symlinks outside the repository | Could scan and map files outside the project boundary | Resolve symlinks and verify they stay within the repo root before scanning |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Silent scanning with no progress indication | User thinks the tool is frozen on large repos | Show a progress bar or streaming log: "Scanning... 234/1,200 files, detected: TypeScript + React + PostgreSQL" |
| Generating 20+ files without explanation | User doesn't understand what was generated or why | Show a generation summary: list each file, its purpose, and one-line description of what it configures |
| No dry-run mode | User can't preview what will be generated before it writes to disk | Implement --dry-run that shows what would be generated without writing files |
| Overwriting existing CLAUDE.md without backup | User loses their manually crafted rules | Detect existing files, create .bak backups, and merge/append rather than overwrite |
| Requiring project-specific knowledge the user doesn't have | Asking "What ORM do you use?" when it's detectable from dependencies | Auto-detect everything possible; only ask questions the scanner genuinely can't answer |
| All-or-nothing generation | User wants agents but not Jira integration, has to accept everything | Generate modular configs; let users select which components to generate (--skip-jira, --skip-agents, etc.) |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Stack detection:** Often missing framework version detection -- verify the generated config references the correct version of React/Next.js/Django/etc., not just the framework name
- [ ] **Permission config:** Often missing stack-specific build commands in the allow list -- verify that `npm test` / `pytest` / `cargo test` actually runs without approval prompts
- [ ] **Git convention detection:** Often missing branch naming patterns -- verify both commit message format AND branch naming conventions were detected and confirmed
- [ ] **Schema mapping:** Often missing relationship/foreign key detection -- verify the schema map includes table relationships, not just table names and columns
- [ ] **Agent configs:** Often missing shared context -- verify all agents reference the same CLAUDE.md ground truth and don't have contradictory instructions
- [ ] **File structure map:** Often missing semantic annotations -- verify the map explains what each area does, not just lists directory names
- [ ] **Security config:** Often missing deny rules for symlink traversal and .env access -- verify the permission config blocks access to sensitive files
- [ ] **Background agents:** Often missing circuit breakers -- verify agents have token budgets, timeouts, and backoff strategies configured

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| CLAUDE.md too large | LOW | Re-run generator with strict size limits; move excess content to skill files |
| Wrong stack detected | LOW | Re-run with manual overrides; delete and regenerate affected configs |
| Bad convention inference | LOW | Edit detected conventions in config; re-run convention detection with filters |
| Overly permissive security | MEDIUM | Audit generated permissions; apply deny-first template; re-scan for exposed secrets |
| Stale maps causing agent errors | MEDIUM | Run manual refresh; add staleness checks to agents; implement hook-based updates |
| Background agent runaway | LOW | Kill the agent process; review logs for loop cause; add circuit breakers |
| Conflicting agent configs | HIGH | Requires redesigning agent hierarchy and re-generating all agent configs with conflict resolution rules |
| Secrets exposed in generated configs | HIGH | Rotate all exposed credentials; remove secrets from git history (git filter-branch); add scanning exclusions |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| CLAUDE.md token explosion | Phase 1: Core Scanner + Generation | Measure output token count; verify under 2,000 tokens; test with real Claude Code session |
| False positive stack detection | Phase 1: Core Scanner | Test against 10+ diverse repos (monorepo, polyglot, single-stack, docs-heavy) |
| Git convention misreads | Phase 1: Core Scanner | Test against repos with bot commits, convention transitions, mixed styles |
| Permissive security defaults | Phase 1: Permission Generation | Security review of generated permissions; test that deny rules block exfiltration vectors |
| Stale maps | Phase 2: Map Generation + Phase 3: Auto-Refresh | Modify files after generation; verify maps update correctly via hooks |
| Background agent resource exhaustion | Phase 4: Background Agents | Load test with slow external services; verify circuit breakers trigger |
| Conflicting agent configs | Phase 3: Agent Generation | Run all agents against same synthetic scenario; check for contradictions |
| Secrets in generated output | Phase 1: Core Scanner | Scan generated output for common secret patterns; verify .env exclusion |

## Sources

- [Claude Code Context Window Management](https://www.morphllm.com/claude-code-context-window)
- [CLAUDE.md Token Budget Analysis](https://medium.com/@kjramsy/your-claude-md-is-eating-your-token-budget-heres-how-to-fix-it-b8d6c4d1c986)
- [Claude Code Permissions Documentation](https://code.claude.com/docs/en/permissions)
- [Claude Code Security Best Practices](https://www.backslash.security/blog/claude-code-security-best-practices)
- [Jira Cloud Rate Limiting](https://developer.atlassian.com/cloud/jira/platform/rate-limiting/)
- [GitHub API Rate Limiting Best Practices](https://docs.github.com/rest/guides/best-practices-for-using-the-rest-api)
- [GitHub Webhooks Documentation](https://docs.github.com/en/webhooks/about-webhooks)
- [AI Context Windows Engineering Guide](https://www.kinde.com/learn/ai-for-software-engineering/best-practice/ai-context-windows-engineering-around-token-limits-in-large-codebases/)
- [Context Packing Strategies](https://www.docker.com/blog/context-packing-context-window/)
- [AI Agent Monitoring Best Practices](https://uptimerobot.com/knowledge-hub/monitoring/ai-agent-monitoring-best-practices-tools-and-metrics/)
- [GSD Multi-Stack Detection Issue](https://github.com/gsd-build/get-shit-done/issues/202)
- [Claude Code Cost Management](https://code.claude.com/docs/en/costs)
- [CodeRabbit Rate Limiting Strategies](https://www.coderabbit.ai/blog/squeezing-water-from-stone)

---
*Pitfalls research for: CLI codebase analysis and AI assistant configuration generation*
*Researched: 2026-03-06*
