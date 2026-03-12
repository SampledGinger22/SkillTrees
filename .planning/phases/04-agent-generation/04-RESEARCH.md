# Phase 4: Agent Generation - Research

**Researched:** 2026-03-12
**Domain:** Claude Code subagent file generation, multi-agent team architecture
**Confidence:** HIGH

## Summary

Phase 4 generates 8 Claude Code subagent markdown files (`.claude/agents/st-{name}.md`), a GUIDE.md, and a review settings config. The core domain is well-understood: Claude Code subagents use YAML frontmatter + markdown body, the frontmatter schema is documented by Anthropic, and the existing codebase provides a proven generator pattern (registry + line-builder + merge markers) that maps directly to agent generation.

The primary technical challenge is prompt engineering at scale -- each agent needs a project-specific system prompt that references actual paths, conventions, and tools from the scanned project. The secondary challenge is the inter-agent coordination model (domain authority, cross-visibility, adversarial review workflow) which must be encoded in prompt text rather than runtime mechanisms.

**Primary recommendation:** Follow the exact same generator architecture as skill generation (SKILL_GENERATORS registry pattern) but with an AGENT_GENERATORS registry, adapted AgentDefinition type, and buildAgentFile() builder. Reuse shared.ts helpers (buildStackArray, inferProjectType, projectReferences, structuralStrategyLines) directly.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- All 8 agents always generated -- no selection UX. Every project gets the full team
- Scan-driven suggestions beyond base 8 -- Tool analyzes scan results and suggests additional scope/focus per agent
- Standard Claude Code convention -- `.claude/agents/st-{name}.md` with YAML frontmatter + markdown body
- Frontmatter fields: `name`, `description`, `tools`, `model` (Claude Code native) plus custom: `generated-by`, `generated-at`, `stack`, `project-type`, `requires`
- Body is the system prompt -- structured workflow/checklist
- Single GUIDE.md for all agents -- `.claude/agents/GUIDE.md`
- Domain authority model for hierarchy
- 3-round fixed cap (internal) for adversarial review
- 3-round external cycle for CodeRabbit/GitHub reviewer feedback
- Model tiers: Quality (engineer, adversarial, security, PR reviewer), Balanced (tester, QA), Budget (TPM, support)
- Budget agents get crystal-clear prompts with more explicit structure
- Review settings in a separate configurable settings file
- Post-generation override only for model tiers

### Claude's Discretion
- Agent dependency graph and execution ordering
- Context management strategy across agents
- Exact tool allowlists per agent
- Internal prompt structure and instruction wording
- Review settings file location and format
- How agents reference each other's output
- GUIDE.md structure and content depth

### Deferred Ideas (OUT OF SCOPE)
- Hook-based auto-refresh of agent configs -- Phase 5
- Wave-based parallel execution (OPS-01) -- Phase 6
- MCP server references in agent configs -- Phase 6
- Session pause/resume context handoff -- Phase 5
- Decision journal (ADR) integration with TPM -- Phase 5
- Atomic git commit enforcement in engineer -- Phase 5
- CodeRabbit background monitoring agent -- Phase 6
- Configurable skill prefix -- future enhancement
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AGNT-01 | Principal engineer agent config | Generator function using scan data for architecture/implementation prompts |
| AGNT-02 | Tester agent config | Generator using test framework detection, coverage gaps from scan |
| AGNT-03 | QA agent config | Generator using acceptance criteria patterns from discussion |
| AGNT-04 | Security agent config | Generator using compliance frameworks, dependency data from scan |
| AGNT-05 | TPM agent config | Generator using ticket workflow from discussion, budget-tier explicit prompts |
| AGNT-06 | Customer support agent config | Generator using incident process from discussion, budget-tier prompts |
| AGNT-07 | PR reviewer agent config | Generator using code conventions, structural strategy from scan |
| AGNT-08 | Adversarial reviewer agent config | Generator encoding 3+3 round workflow with convergence criteria |
| AGNT-09 | All configs project-specific | Reuse projectReferences(), buildStackArray(), structuralStrategyLines() |
| AGNT-10 | Explicit hierarchy and shared ground truth | Domain authority encoded in each agent's prompt + shared GUIDE.md |
| AGNT-11 | Model profile tiers | `model` frontmatter field maps to sonnet/opus/haiku aliases |
| METH-02 | Adversarial review mindset | Adversarial agent prompt with "find the flaw" instructions |
| METH-03 | Convergence criteria | Review settings config with severity threshold, round caps |
| METH-04 | Feedback routing | Finding categorization (spec-flaw, test-gap, impl-bug, convention-violation) in prompts |
| OPS-03 | Model profile system | ModelTier type + mapping to Claude Code model aliases |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | 5.x | Implementation language | Project standard |
| Vitest | latest | Test framework | Project standard (package.json: `"test": "vitest"`) |
| js-yaml | 4.x | YAML frontmatter generation | Already in project dependencies |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none needed) | - | - | All dependencies already in project |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| js-yaml for frontmatter | Manual string building | Skills already use manual string building for frontmatter (buildFrontmatter in shared.ts). Follow same pattern for consistency -- no need for js-yaml |

**No new dependencies required.** All agent generation uses existing project infrastructure.

## Architecture Patterns

### Recommended Project Structure
```
src/output/generators/agents/
  shared.ts          # AgentDefinition type, buildAgentFrontmatter(), buildAgentFile(), buildGuide()
  index.ts           # AGENT_GENERATORS registry, generateAllAgents()
  engineer.ts        # Principal engineer generator
  tester.ts          # Tester generator
  qa.ts              # QA generator
  security.ts        # Security analyst generator
  tpm.ts             # TPM generator
  support.ts         # Customer support generator
  pr-reviewer.ts     # PR reviewer generator
  adversarial.ts     # Adversarial reviewer generator
  review-settings.ts # Review settings config generator
  tools.ts           # Per-agent tool allowlist definitions
src/shared/types.ts  # Add AgentName, ModelTier, ReviewSettings types
```

### Pattern 1: Agent Generator Registry (mirrors SKILL_GENERATORS)
**What:** A `Record<AgentName, AgentGenerator>` mapping all 8 agent names to generator functions.
**When to use:** Always -- this is the top-level dispatch for agent generation.
**Example:**
```typescript
// Mirrors src/output/generators/skills/index.ts
export type AgentName =
  | 'engineer'
  | 'tester'
  | 'qa'
  | 'security'
  | 'tpm'
  | 'support'
  | 'pr-reviewer'
  | 'adversarial';

export type ModelTier = 'quality' | 'balanced' | 'budget';

export type AgentGenerator = (
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
) => GeneratedFile[];

export const AGENT_GENERATORS: Record<AgentName, AgentGenerator> = {
  'engineer': generateEngineerAgent,
  'tester': generateTesterAgent,
  // ... etc
};

export function generateAllAgents(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  for (const generator of Object.values(AGENT_GENERATORS)) {
    files.push(...generator(walkthrough, discussion));
  }
  // Add GUIDE.md
  files.push(generateGuide(walkthrough, discussion));
  // Add review settings
  files.push(generateReviewSettings(discussion));
  return files;
}
```

### Pattern 2: AgentDefinition Type + Builder
**What:** A structured type that captures all agent metadata, mapped to Claude Code's YAML frontmatter fields.
**When to use:** Every individual agent generator creates an AgentDefinition and passes it to buildAgentFile().
**Example:**
```typescript
export interface AgentDefinition {
  name: AgentName;
  description: string;          // Claude uses this for auto-delegation
  model: 'opus' | 'sonnet' | 'haiku';  // Claude Code model aliases
  tier: ModelTier;              // SkillTrees metadata (quality/balanced/budget)
  tools: string[];              // Claude Code tool names
  disallowedTools?: string[];   // Tools to deny
  skills?: string[];            // Skills to preload
  memory?: 'project';           // Memory scope
  // SkillTrees custom frontmatter
  stack: string[];
  projectType: ProjectType;
  requires: string[];
}

// Maps ModelTier to Claude Code model alias
const MODEL_TIER_MAP: Record<ModelTier, string> = {
  quality: 'opus',
  balanced: 'sonnet',
  budget: 'haiku',
};

export function buildAgentFrontmatter(def: AgentDefinition): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push(`name: st-${def.name}`);
  lines.push(`description: ${def.description}`);
  lines.push(`model: ${def.model}`);
  lines.push(`tools: ${def.tools.join(', ')}`);
  if (def.disallowedTools?.length) {
    lines.push(`disallowedTools: ${def.disallowedTools.join(', ')}`);
  }
  if (def.skills?.length) {
    lines.push('skills:');
    for (const skill of def.skills) {
      lines.push(`  - ${skill}`);
    }
  }
  if (def.memory) {
    lines.push(`memory: ${def.memory}`);
  }
  // Custom SkillTrees metadata
  lines.push(`generated-by: skilltrees`);
  lines.push(`generated-at: ${new Date().toISOString().split('T')[0]}`);
  lines.push(`stack: [${def.stack.join(', ')}]`);
  lines.push(`project-type: ${def.projectType}`);
  lines.push(`requires: [${def.requires.join(', ')}]`);
  lines.push(`tier: ${def.tier}`);
  lines.push('---');
  return lines.join('\n');
}
```

### Pattern 3: Tool Allowlists Per Agent Role
**What:** Each agent gets a curated tool list based on its role and the project's trust level.
**When to use:** Every agent definition specifies tools.
**Example:**
```typescript
// Read-only agents (exploratory roles)
const READ_ONLY_TOOLS = ['Read', 'Glob', 'Grep', 'Bash'];

// Full-access agents (implementation roles)
const FULL_TOOLS = ['Read', 'Glob', 'Grep', 'Bash', 'Write', 'Edit'];

// Agent-specific tool maps
export const AGENT_TOOLS: Record<AgentName, string[]> = {
  'engineer': FULL_TOOLS,
  'tester': FULL_TOOLS,
  'qa': READ_ONLY_TOOLS,         // QA validates, doesn't implement
  'security': READ_ONLY_TOOLS,   // Security audits, doesn't fix
  'tpm': READ_ONLY_TOOLS,        // TPM plans, doesn't implement
  'support': READ_ONLY_TOOLS,    // Support triages, doesn't fix
  'pr-reviewer': READ_ONLY_TOOLS,// Reviews, doesn't modify
  'adversarial': READ_ONLY_TOOLS,// Reviews, doesn't modify
};
```

### Pattern 4: Budget-Tier Prompt Enrichment
**What:** Budget-tier agents (haiku model) get more explicit, structured prompts to compensate for lighter reasoning.
**When to use:** TPM and Customer Support generators.
**Example:**
```typescript
function budgetTierSection(title: string, items: string[]): string {
  const lines: string[] = [];
  lines.push(`## ${title}`);
  lines.push('');
  lines.push('Follow these steps IN ORDER. Do NOT skip steps.');
  lines.push('');
  for (let i = 0; i < items.length; i++) {
    lines.push(`${i + 1}. ${items[i]}`);
  }
  lines.push('');
  return lines.join('\n');
}
```

### Pattern 5: Review Settings Config File
**What:** A JSON config file for review workflow settings, separate from agent prompts.
**When to use:** Generated alongside agents. Referenced by adversarial reviewer and PR reviewer.
**Location:** `.claude/review-settings.json`
**Example:**
```typescript
export interface ReviewSettings {
  convergenceSeverity: 'critical' | 'high' | 'medium' | 'low';
  maxInternalRounds: number;   // default 3
  maxExternalRounds: number;   // default 3
  autoRouteFindings: boolean;  // default true
  findingCategories: string[]; // ['spec-flaw', 'test-gap', 'implementation-bug', 'convention-violation']
}
```

### Anti-Patterns to Avoid
- **Runtime agent communication:** Agents are markdown files, not running processes. Do NOT design inter-agent messaging. Cross-visibility is encoded in prompts ("check security findings at...").
- **Overlapping domains:** Each agent must have clear domain boundaries. The engineer should not do security reviews; the security agent should not suggest implementation approaches.
- **Hardcoded review thresholds in prompts:** Review settings belong in the config file, not baked into agent system prompts. Agents reference the config file path.
- **Generic prompts across tiers:** Budget-tier agents MUST have more explicit instructions than quality-tier agents. Do not use the same prompt structure for opus and haiku.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| YAML frontmatter generation | Custom YAML serializer | String concatenation (line-builder) | Matches existing buildFrontmatter() pattern in skills/shared.ts. Agent frontmatter is simple key-value pairs |
| Model tier mapping | Complex tier selection logic | Static `MODEL_TIER_MAP` constant | Tiers are locked decisions from CONTEXT.md. Map is 3 entries |
| Tool allowlists | Dynamic tool discovery | Static `AGENT_TOOLS` map | Tool names are Claude Code constants. Static map is clearer |
| Merge marker wrapping | Custom merge logic | Existing mergeMarkedContent() from src/output/merge.ts | Already proven, tested, handles all edge cases |
| Project references in prompts | Custom extraction | Existing projectReferences() from skills/shared.ts | Same walkthrough data, same extraction needs |
| Stack/project type detection | Custom detection | Existing buildStackArray() + inferProjectType() | Already tested and proven in skill generators |
| File writing pipeline | Custom writer | Existing writeOutputFiles() pattern | Agent files are GeneratedFile[] just like skill files |

**Key insight:** Agent generation is structurally identical to skill generation. The only new complexity is prompt content (what each agent's system prompt says). The infrastructure -- frontmatter building, file writing, merge markers, registry dispatch -- is already built and tested.

## Common Pitfalls

### Pitfall 1: Non-Standard Frontmatter Fields Break Claude Code
**What goes wrong:** Adding custom YAML fields that Claude Code doesn't recognize could cause parsing errors or be silently ignored.
**Why it happens:** The CONTEXT.md specifies custom fields (`generated-by`, `generated-at`, `stack`, `project-type`, `requires`, `tier`) alongside native fields.
**How to avoid:** Claude Code tolerates unknown frontmatter fields -- they're parsed but ignored. This is safe. However, ensure native fields (`name`, `description`, `tools`, `model`) use exact expected types. `tools` is a comma-separated string in YAML, not an array. `model` must be a valid alias (`sonnet`, `opus`, `haiku`, `inherit`) or full model ID.
**Warning signs:** Agent files load but Claude doesn't use the right model or tools.

### Pitfall 2: Tools Field Format
**What goes wrong:** Using YAML array syntax for tools when Claude Code expects comma-separated string.
**Why it happens:** Official docs show `tools: Read, Glob, Grep` (comma-separated) not `tools: [Read, Glob, Grep]`.
**How to avoid:** Use comma-separated string format: `tools: Read, Glob, Grep, Bash`.
**Warning signs:** Tools not available to subagent at runtime.

### Pitfall 3: Agent Description Quality Determines Delegation
**What goes wrong:** Claude doesn't delegate to the right agent because descriptions are vague.
**Why it happens:** Claude uses the `description` field to decide WHEN to delegate. Vague descriptions like "handles code" cause ambiguity.
**How to avoid:** Write descriptions that are specific about trigger conditions: "Expert code review specialist. Proactively reviews code for quality, security, and maintainability. Use immediately after writing or modifying code."
**Warning signs:** Claude uses wrong agent or doesn't delegate at all.

### Pitfall 4: Subagents Cannot Spawn Other Subagents
**What goes wrong:** Designing agents that delegate to other agents at runtime.
**Why it happens:** Mental model assumes agents can communicate.
**How to avoid:** Encode cross-agent awareness in prompts ("After completing your review, note findings in a structured format that the engineer agent can consume"). Cross-visibility is achieved through shared file conventions, not runtime delegation.
**Warning signs:** Agent prompt references "delegate to" or "invoke" another agent.

### Pitfall 5: System Prompt Length vs Context Window
**What goes wrong:** Massive system prompts consume too much of the subagent's context window.
**Why it happens:** Trying to encode all project knowledge directly in the prompt.
**How to avoid:** Use `skills` field to preload relevant skill content. Reference `.claude/docs/` paths in the prompt for the agent to read on-demand. Keep the body focused on workflow/checklist, not encyclopedic knowledge.
**Warning signs:** Agent runs out of context quickly, produces poor results on large codebases.

### Pitfall 6: Memory Field Creates Persistent State
**What goes wrong:** Agents accumulate stale knowledge across sessions.
**Why it happens:** Setting `memory: project` without understanding cleanup implications.
**How to avoid:** Use `memory: project` judiciously -- it creates `.claude/agent-memory/<name>/` directories. Only enable for agents where cross-session learning is valuable (e.g., PR reviewer learning codebase patterns). Most agents should NOT have memory enabled in initial generation.
**Warning signs:** Agent makes decisions based on outdated project context.

### Pitfall 7: Budget-Tier Agents with Ambiguous Prompts
**What goes wrong:** Haiku model misinterprets open-ended instructions.
**Why it happens:** Prompt written for opus-level reasoning applied to haiku.
**How to avoid:** Budget-tier prompts must use numbered steps, explicit conditions, concrete examples. No "use your judgment" -- instead "if X then do Y, otherwise do Z."
**Warning signs:** TPM or Support agents produce inconsistent or confused output.

## Code Examples

### Agent Generator Function (following existing pattern)
```typescript
// Source: Pattern from src/output/generators/skills/fix-bug.ts adapted for agents
export function generateEngineerAgent(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);
  const strategyLines = structuralStrategyLines(walkthrough, discussion);

  const def: AgentDefinition = {
    name: 'engineer',
    description: 'Principal engineer for implementation, architecture decisions, and code quality. Use for feature implementation, bug fixes, refactoring, and architecture changes.',
    model: MODEL_TIER_MAP.quality,  // 'opus'
    tier: 'quality',
    tools: AGENT_TOOLS.engineer,
    skills: ['st-fix-bug', 'st-add-feature', 'st-add-integration', 'st-spec'],
    memory: 'project',
    stack,
    projectType,
    requires: ['stack', 'git-conventions', 'code-conventions', 'discussion.workflow'],
  };

  const body = buildEngineerBody(refs, strategyLines, walkthrough, discussion);

  return [{
    path: `.claude/agents/st-engineer.md`,
    content: buildAgentFile(def, body),
    description: 'Principal engineer agent config',
  }];
}
```

### Domain Authority Section (in each agent's body)
```typescript
// Source: Project-specific pattern from CONTEXT.md decisions
function domainAuthoritySection(agentName: AgentName): string {
  const lines: string[] = [];
  lines.push('## Authority & Boundaries');
  lines.push('');
  lines.push('### Your Domain');

  const domains: Record<AgentName, string> = {
    'engineer': 'Implementation approach, architecture decisions, code quality. You have final say on HOW to implement.',
    'tester': 'Test strategy, coverage requirements, test quality. You decide what tests are needed.',
    'qa': 'Acceptance criteria, edge case validation, regression checking. You decide if requirements are met.',
    'security': 'Security decisions, vulnerability assessment, compliance checks. You have final say on security.',
    'tpm': 'Priority assessment, scope tracking, scheduling. You decide what gets done when.',
    'support': 'Issue triage, reproduction steps, user communication. You decide issue priority from user perspective.',
    'pr-reviewer': 'Code review standards, convention adherence, cross-file impact. You decide if code meets standards.',
    'adversarial': 'Finding flaws, edge cases, failure modes. You decide if implementation is robust enough.',
  };

  lines.push(domains[agentName]);
  lines.push('');
  lines.push('### Shared Ground Truth');
  lines.push('- ALWAYS defer to CLAUDE.md and `.claude/docs/` for project rules');
  lines.push('- NEVER contradict established conventions');
  lines.push('- When you find issues outside your domain, NOTE them and tag the relevant agent');
  lines.push('- Do NOT act on issues outside your domain');
  lines.push('');
  return lines.join('\n');
}
```

### Review Settings Config Generation
```typescript
// Source: CONTEXT.md review settings decision
export function generateReviewSettings(
  discussion: DiscussionResult,
): GeneratedFile {
  const settings: ReviewSettings = {
    convergenceSeverity: 'high',       // Default: high severity blocks convergence
    maxInternalRounds: 3,
    maxExternalRounds: 3,
    autoRouteFindings: true,
    findingCategories: [
      'spec-flaw',
      'test-gap',
      'implementation-bug',
      'convention-violation',
    ],
  };

  return {
    path: '.claude/review-settings.json',
    content: JSON.stringify(settings, null, 2),
    description: 'Review workflow settings (convergence, round caps, routing)',
  };
}
```

### Writer Integration
```typescript
// Source: Pattern from src/output/writer.ts steps 8-9
// In writeOutputFiles(), add after best-practices generation:

// 10. Agent files (always generated -- no selection)
const agentFiles = generateAllAgents(walkthrough, discussion);
for (const af of agentFiles) {
  const wrapped = `${MARKER_START}\n${af.content}\n${MARKER_END}`;
  const existingContent = existingFiles?.agentFiles?.[af.path];
  const finalContent = existingContent
    ? mergeMarkedContent(existingContent, af.content)
    : wrapped;
  filesToWrite.push({
    path: af.path,
    content: finalContent,
    description: af.description,
  });
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Claude Code "Task" tool | Claude Code "Agent" tool | v2.1.63 | Task tool renamed to Agent. Existing `Task(...)` refs still work as aliases |
| No memory for agents | Persistent memory scopes (user/project/local) | 2025+ | Agents can learn across sessions via memory directories |
| No background tasks | Background subagent execution | 2025+ | Agents can run concurrently with Ctrl+B or `background: true` |
| No skill preloading | `skills` field in frontmatter | 2025+ | Agent context can be pre-loaded with skill content |
| No isolation | `isolation: worktree` field | 2025+ | Agents can work in temporary git worktrees |

**Not yet available (deferred to later phases):**
- Agent teams (multi-session coordination) -- different from subagents; uses `--agent-teams` flag
- MCP server scoping per agent (Phase 6)

## Open Questions

1. **Should agents use `memory: project` by default?**
   - What we know: Memory creates `.claude/agent-memory/<name>/` dirs, persists across sessions
   - What's unclear: Whether initial generation should enable memory or leave it for users to opt into
   - Recommendation: Enable for engineer and PR reviewer only (highest cross-session value). Other agents start without memory.

2. **Should agents preload skills via the `skills` field?**
   - What we know: Skills field injects full content into context at startup. Subagents don't inherit parent skills.
   - What's unclear: Whether preloading relevant skills (e.g., engineer gets fix-bug, add-feature) helps or wastes context.
   - Recommendation: Preload 2-3 most relevant skills per agent. The context cost is worth the behavioral guidance.

3. **How should agents reference each other's output?**
   - What we know: Subagents cannot spawn other subagents. Cross-visibility must be via shared files or conventions.
   - What's unclear: Exact file-based convention for inter-agent findings.
   - Recommendation: Each agent that produces findings writes them to a structured location (e.g., `.claude/agent-output/security-findings.md`). Other agents' prompts reference these paths. This is a prompt convention, not runtime infrastructure.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (latest) |
| Config file | Implicit via package.json `"test": "vitest"` |
| Quick run command | `npx vitest run tests/output/generators/agents/` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AGNT-01 | Engineer agent generated with correct frontmatter + body | unit | `npx vitest run tests/output/generators/agents/engineer.test.ts -x` | Wave 0 |
| AGNT-02 | Tester agent generated | unit | `npx vitest run tests/output/generators/agents/tester.test.ts -x` | Wave 0 |
| AGNT-03 | QA agent generated | unit | `npx vitest run tests/output/generators/agents/qa.test.ts -x` | Wave 0 |
| AGNT-04 | Security agent generated with compliance refs | unit | `npx vitest run tests/output/generators/agents/security.test.ts -x` | Wave 0 |
| AGNT-05 | TPM agent generated with budget-tier explicitness | unit | `npx vitest run tests/output/generators/agents/tpm.test.ts -x` | Wave 0 |
| AGNT-06 | Support agent generated with budget-tier explicitness | unit | `npx vitest run tests/output/generators/agents/support.test.ts -x` | Wave 0 |
| AGNT-07 | PR reviewer agent generated | unit | `npx vitest run tests/output/generators/agents/pr-reviewer.test.ts -x` | Wave 0 |
| AGNT-08 | Adversarial agent with 3+3 round workflow | unit | `npx vitest run tests/output/generators/agents/adversarial.test.ts -x` | Wave 0 |
| AGNT-09 | All agents contain project-specific refs | unit | `npx vitest run tests/output/generators/agents/shared.test.ts -x` | Wave 0 |
| AGNT-10 | Domain authority + ground truth in each agent | unit | `npx vitest run tests/output/generators/agents/shared.test.ts -x` | Wave 0 |
| AGNT-11 | Model tier mapping correct | unit | `npx vitest run tests/output/generators/agents/shared.test.ts -x` | Wave 0 |
| METH-02 | Adversarial prompt has "find the flaw" instructions | unit | `npx vitest run tests/output/generators/agents/adversarial.test.ts -x` | Wave 0 |
| METH-03 | Review settings generated with convergence criteria | unit | `npx vitest run tests/output/generators/agents/review-settings.test.ts -x` | Wave 0 |
| METH-04 | Finding categories in review settings | unit | `npx vitest run tests/output/generators/agents/review-settings.test.ts -x` | Wave 0 |
| OPS-03 | ModelTier type + mapping exists | unit | `npx vitest run tests/output/generators/agents/shared.test.ts -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run tests/output/generators/agents/ -x`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/output/generators/agents/fixtures.ts` -- shared makeWalkthrough/makeDiscussion (reuse from skills/fixtures.ts or import)
- [ ] `tests/output/generators/agents/shared.test.ts` -- covers AgentDefinition type, buildAgentFrontmatter, buildAgentFile, model tier mapping, domain authority, tool allowlists
- [ ] `tests/output/generators/agents/engineer.test.ts` -- engineer agent output structure
- [ ] `tests/output/generators/agents/tester.test.ts` -- tester agent output structure
- [ ] `tests/output/generators/agents/qa.test.ts` -- QA agent output structure
- [ ] `tests/output/generators/agents/security.test.ts` -- security agent with compliance
- [ ] `tests/output/generators/agents/tpm.test.ts` -- TPM agent budget-tier explicitness
- [ ] `tests/output/generators/agents/support.test.ts` -- support agent budget-tier
- [ ] `tests/output/generators/agents/pr-reviewer.test.ts` -- PR reviewer output
- [ ] `tests/output/generators/agents/adversarial.test.ts` -- adversarial review workflow encoding
- [ ] `tests/output/generators/agents/review-settings.test.ts` -- review settings config
- [ ] `tests/output/generators/agents/integration.test.ts` -- generateAllAgents produces 8 agents + GUIDE.md + review settings

## Sources

### Primary (HIGH confidence)
- [Claude Code subagent documentation](https://code.claude.com/docs/en/sub-agents) - Complete YAML frontmatter schema, all supported fields, tool configuration, model aliases, permission modes, memory, hooks, skills preloading, examples
- Existing codebase: `src/output/generators/skills/shared.ts`, `src/output/generators/skills/index.ts` - Proven generator pattern
- Existing codebase: `src/output/writer.ts` - File writing pipeline with merge support
- Existing codebase: `src/output/merge.ts` - Merge marker system

### Secondary (MEDIUM confidence)
- [Claude Code multiple agent systems guide (eesel.ai)](https://www.eesel.ai/blog/claude-code-multiple-agent-systems-complete-2026-guide) - Multi-agent patterns
- [Claude Code custom agent framework (dev.to)](https://dev.to/therealmrmumba/claude-codes-custom-agent-framework-changes-everything-4o4m) - Community patterns

### Tertiary (LOW confidence)
- None -- all critical claims verified with official documentation

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - No new dependencies, existing patterns
- Architecture: HIGH - Direct mirror of proven skill generation architecture
- Claude Code agent format: HIGH - Verified against official Anthropic documentation
- Pitfalls: HIGH - Derived from official docs constraints (tool format, model aliases, subagent limitations)
- Prompt engineering for 8 agents: MEDIUM - Prompt quality is subjective; patterns provided but actual effectiveness requires iteration

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (stable domain -- Claude Code agent format unlikely to break)
