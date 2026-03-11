# Phase 2: Context Gathering & Config Generation - Research

**Researched:** 2026-03-11
**Domain:** Interactive discussion UX, config file generation, merge/idempotency logic
**Confidence:** HIGH

## Summary

Phase 2 extends the Phase 1 scanning + walkthrough pipeline with a new discussion phase that gathers operational context (workflow patterns, autonomy boundaries, compliance, tribal knowledge) and then generates CLAUDE.md, `.claude/settings.json`, `.claude/docs/`, `.claude/rules/`, and a post-init onboarding summary. The codebase already has well-established patterns for interactive prompts (`@clack/prompts`), category-based walkthrough composition, file generation via line-builder arrays, dry-run support, and state persistence. Phase 2 reuses all of these.

The `.claude/settings.json` permissions format is well-documented: it uses `allow`, `ask`, and `deny` arrays with `Tool(specifier)` syntax. Rules evaluate in deny > ask > allow order. Bash rules support glob wildcards. Read/Edit rules follow gitignore patterns. This is the target format for PERM-01 through PERM-05.

**Primary recommendation:** Follow the exact category-function composition pattern from Phase 1 walkthrough. Discussion questions become a new set of category functions under `src/prompts/discussion/`. Generators become new modules under `src/output/generators/`. State extends with `discussionAnswers` and `permissionsConfig` keys. The CLI action inserts `runDiscussion()` between `runWalkthrough()` and `writeOutputFiles()`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Discussion Question Flow:** Tiered essentials + conditional. 15-20 questions total. Mixed UX by question type (yes/no, multi-select, free-text). Compliance: checklist + consequence preview
- **CLAUDE.md Content Strategy:** Rules-first allocation. Fixed section budgets initially, then redistribute unused lines. Workflow summary in CLAUDE.md (3 lines), detail in skills. Existing CLAUDE.md handling: user chooses (replace or merge with `<!-- skilltrees:generated -->` marker)
- **Reference File Architecture:** Pointers everywhere, no content copies. Staleness prevention via targeted re-scan. Topic-based top level, scan-driven subdivisions (.claude/docs/architecture/, conventions/, compliance/, workflows/)
- **.claude/rules/ Generation:** Scoped per-directory rule files from scan results. Complements CLAUDE.md with directory-scoped rules
- **Knowledge Validation (3 layers):** Layer 1 (CLAUDE.md instruction), Layer 2 (Skills — primary mechanism with forced proof of loading), Layer 3 (Hooks — hard safety only)
- **Idempotent Re-Run Behavior:** Always ask user for re-run vs fresh. Discussion re-run: summary + selective re-do. Generated files: regenerate, diff, confirm. Scan: smart re-scan. settings.json: own keys only
- **Permission Rule Design:** Progressive trust with 3 levels (strict/standard/permissive). Full command listing. Allow list from scan only + user additions. Sensitive file patterns: universal base + stack-specific + scan-detected. Read/write split for access control

### Claude's Discretion
- Exact wording of discussion questions (as long as they cover DISC-01 through DISC-08)
- CLAUDE.md section ordering within the rules-first priority
- Internal file generation implementation (template engine choice, string builders, etc.)
- Exact diff presentation format during re-run merges
- Which scan results map to which .claude/docs/ subdivisions

### Deferred Ideas (OUT OF SCOPE)
- Configurable skill prefix (future enhancement)
- Hook-based automatic re-scan (Phase 5)
- MCP server configuration and connection testing (Phase 6)
- Convention drift detection alerting (Phase 5)
- AST-level parsing for deeper reference file generation (v2)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DISC-01 | Questioning phase after scanning for operational context | Discussion category functions using @clack/prompts, conditional question triggering from scan results |
| DISC-02 | Team workflow patterns (code review, deployment, testing) | Workflow category questions with multi-select for deployment methods, free-text for process details |
| DISC-03 | Org-specific conventions (approvals, tickets, naming) | Conventions category, complements code-detected conventions from Phase 1 scan |
| DISC-04 | Bug fix, feature, incident handling workflows | Workflow category, feeds into CLAUDE.md workflow section and future skill generation |
| DISC-05 | Autonomy boundaries (what Claude should/shouldn't do) | Boundaries category, directly maps to CLAUDE.md constraints and permission trust level |
| DISC-06 | Tribal knowledge (undocumented patterns, gotchas) | Free-text input category, populates CLAUDE.md constraints and .claude/docs/ |
| DISC-07 | Incorporate answers into CLAUDE.md, skills, agent configs | Generator modules consume DiscussionResult to produce all output files |
| DISC-08 | Compliance/regulatory requirements with config impact | Compliance category with multiselect + consequence preview UX pattern |
| CLMD-01 | Generate project-specific CLAUDE.md | Line-builder generator using scan results + discussion answers |
| CLMD-02 | CLAUDE.md under 200 lines / 2000 tokens | Fixed section budgets with redistribution; overflow to docs/rules |
| CLMD-03 | Includes overview, build/test, conventions, structure, constraints | Section-based generation from WalkthroughResult + DiscussionResult |
| CLMD-04 | References skill files and agent configs by path | Pointer lines in CLAUDE.md referencing .claude/docs/, skills/ paths |
| CLMD-05 | Includes detected branch/commit conventions as enforced rules | Pulls from confirmed gitConventions in WalkthroughResult |
| PERM-01 | Generate .claude/settings.json with safe defaults | Permission generator using allow/deny/ask arrays with Tool(specifier) syntax |
| PERM-02 | Stack-aware permissions (allow detected build commands) | Allow list built from scan results (package.json scripts, Makefile targets) |
| PERM-03 | Deny destructive operations by default | Universal deny list: rm -rf, git push --force, DROP TABLE, etc. |
| PERM-04 | Deny reading sensitive files by default | Read deny rules: .env*, *.pem, *.key, secrets/, plus stack-specific additions |
| PERM-05 | User can override any permission during confirmation | Interactive permission review step with add/remove/whitelist options |
| UX-04 | Idempotent re-runs merge without clobbering | Marker-based detection, diff presentation, selective re-generation, own-keys-only for settings.json |
| UX-05 | Post-init onboarding summary | Markdown summary generator listing all configured files and what they do |
</phase_requirements>

## Standard Stack

### Core (already in project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @clack/prompts | ^1.1.0 | Interactive terminal prompts | Already used for walkthrough; supports text, select, multiselect, confirm, group |
| picocolors | ^1.1.0 | Terminal coloring | Already used throughout; lightweight |
| zod | ^3.24.0 | Schema validation | Already in deps; use for validating discussion answers and generated config shape |
| fast-glob | ^3.3.0 | File discovery | Already used; needed for staleness detection and re-scan filtering |

### Supporting (already in project)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| simple-git | ^3.32.0 | Git operations | Detecting existing configs, checking file modification times |
| js-yaml | ^4.1.0 | YAML parsing | Reading CI configs for command detection |
| vitest | ^3.0.0 | Testing | All unit tests for new modules |

### No New Dependencies Needed

The existing stack covers all Phase 2 needs:
- **Template engine:** Use string template literals + line-builder arrays (established pattern in `cleanup-tasks.ts` and `cleanup-skill.ts`). No Handlebars/EJS needed
- **Diff library:** Not needed for MVP. Show "old content" vs "new content" side-by-side using picocolors formatting. If diff display is unsatisfactory, `diff` npm package is a future option
- **JSON merge:** Use hand-written key-level merge for settings.json (only manage own keys). No lodash.merge needed

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| String builders | Handlebars/EJS templates | Templates add dependency; string builders match existing pattern and are simpler for structured markdown |
| Manual JSON merge | lodash.merge / deepmerge | Overkill when we only manage our own keys in settings.json |
| Custom diff | `diff` npm package | Only needed if side-by-side comparison of re-run changes is insufficient with simple before/after display |

## Architecture Patterns

### Recommended Project Structure
```
src/
  prompts/
    discussion/           # NEW: Discussion question categories
      index.ts            # runDiscussion() orchestrator
      types.ts            # DiscussionQuestion, DiscussionAnswer, DiscussionResult
      categories/
        workflow.ts       # DISC-02, DISC-04
        conventions.ts    # DISC-03
        autonomy.ts       # DISC-05
        tribal.ts         # DISC-06
        compliance.ts     # DISC-08
  output/
    generators/           # NEW: Config file generators
      claude-md.ts        # CLMD-01 through CLMD-05
      settings-json.ts    # PERM-01 through PERM-05
      reference-docs.ts   # .claude/docs/ generation
      scoped-rules.ts     # .claude/rules/ generation
      onboarding.ts       # UX-05 post-init summary
    merge.ts              # NEW: UX-04 idempotent merge logic
  shared/
    permissions.ts        # NEW: Permission rule types, trust levels, deny lists
    sensitive-files.ts    # NEW: Universal + stack-specific sensitive file patterns
```

### Pattern 1: Discussion Category Functions (mirrors walkthrough categories)
**What:** Each DISC requirement maps to a category function that returns typed answers
**When to use:** All discussion questions
**Example:**
```typescript
// src/prompts/discussion/categories/compliance.ts
import * as p from '@clack/prompts';
import { handleCancel } from '../../shared.js';

export interface ComplianceAnswers {
  frameworks: string[];        // Selected compliance frameworks
  consequences: string[];      // What each selection means for config
  customRequirements: string;  // Free-text additional requirements
}

export async function askCompliance(
  scanHints: { hasHealthData?: boolean; hasPaymentCode?: boolean }
): Promise<ComplianceAnswers> {
  // Conditional: skip entirely if no indicators found and user says N/A
  const applicable = await p.confirm({
    message: 'Does this project have compliance/regulatory requirements?',
  });
  handleCancel(applicable);

  if (!applicable) {
    return { frameworks: [], consequences: [], customRequirements: '' };
  }

  const frameworks = await p.multiselect({
    message: 'Select applicable compliance frameworks:',
    options: [
      { value: 'hipaa', label: 'HIPAA', hint: scanHints.hasHealthData ? 'Health data patterns detected' : undefined },
      { value: 'soc2', label: 'SOC2 Type 2' },
      { value: 'pci-dss', label: 'PCI-DSS', hint: scanHints.hasPaymentCode ? 'Payment processing detected' : undefined },
      { value: 'gdpr', label: 'GDPR' },
      { value: 'other', label: 'Other (specify)' },
    ],
  });
  handleCancel(frameworks);

  // Show consequence preview for each selected framework
  const consequences = getConsequences(frameworks as string[]);
  for (const c of consequences) {
    p.log.info(c);
  }

  return { frameworks: frameworks as string[], consequences, customRequirements: '' };
}
```

### Pattern 2: Line-Budget Generator (CLAUDE.md)
**What:** Generate markdown with strict line budgets per section, redistribute unused lines
**When to use:** CLAUDE.md generation (CLMD-02 requires <200 lines)
**Example:**
```typescript
// src/output/generators/claude-md.ts
interface SectionBudget {
  name: string;
  maxLines: number;
  generate: () => string[];
}

function generateClaudeMd(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): string {
  const sections: SectionBudget[] = [
    { name: 'header', maxLines: 5, generate: () => generateHeader(walkthrough) },
    { name: 'workflow', maxLines: 10, generate: () => generateWorkflowSummary(discussion) },
    { name: 'commands', maxLines: 15, generate: () => generateCommands(walkthrough) },
    { name: 'conventions', maxLines: 25, generate: () => generateConventions(walkthrough) },
    { name: 'constraints', maxLines: 30, generate: () => generateConstraints(discussion) },
    { name: 'structure', maxLines: 15, generate: () => generateStructure(walkthrough) },
    { name: 'references', maxLines: 10, generate: () => generateReferences() },
    // ...
  ];

  // Phase 1: generate all sections
  const generated = sections.map(s => ({ ...s, lines: s.generate() }));

  // Phase 2: redistribute unused budget
  const totalBudget = 195; // Leave 5 lines margin
  let usedLines = generated.reduce((sum, s) => sum + Math.min(s.lines.length, s.maxLines), 0);
  // ... redistribution logic

  return generated.flatMap(s => s.lines.slice(0, s.maxLines)).join('\n');
}
```

### Pattern 3: Permission Rule Builder
**What:** Build settings.json permissions from scan results + trust level + user overrides
**When to use:** PERM-01 through PERM-05
**Example:**
```typescript
// src/output/generators/settings-json.ts
type TrustLevel = 'strict' | 'standard' | 'permissive';

interface PermissionConfig {
  allow: string[];
  deny: string[];
}

function buildPermissions(
  scanResults: WalkthroughResult,
  trustLevel: TrustLevel,
  userAdditions: { allow: string[]; remove: string[] },
): PermissionConfig {
  // Universal deny list (all trust levels)
  const deny: string[] = [
    'Bash(rm -rf *)',
    'Bash(git push --force *)',
    'Bash(git push * --force)',
    'Bash(DROP TABLE *)',
    'Bash(DROP DATABASE *)',
    'Read(.env*)',
    'Read(*.pem)',
    'Read(*.key)',
    'Read(secrets/**)',
    'Edit(.env*)',
    'Edit(*.pem)',
    'Edit(*.key)',
  ];

  // Build allow list from scan results
  const allow: string[] = [];
  if (scanResults.stack.testCommand) {
    allow.push(`Bash(${scanResults.stack.testCommand})`);
    allow.push(`Bash(${scanResults.stack.testCommand} *)`);
  }
  // ... more from build, lint commands

  // Trust level adjustments
  if (trustLevel === 'strict') {
    // Only explicitly detected commands allowed
  } else if (trustLevel === 'standard') {
    allow.push('Bash(git status)', 'Bash(git log *)', 'Bash(git diff *)');
  } else if (trustLevel === 'permissive') {
    allow.push('Bash(git *)', 'Bash(npm *)');
  }

  return { allow, deny };
}
```

### Pattern 4: Marker-Based Merge (UX-04)
**What:** Detect `<!-- skilltrees:generated -->` markers in existing files to enable safe re-generation
**When to use:** CLAUDE.md and other generated markdown files on re-run
**Example:**
```typescript
// src/output/merge.ts
const MARKER_START = '<!-- skilltrees:generated -->';
const MARKER_END = '<!-- /skilltrees:generated -->';

function mergeIntoExisting(existingContent: string, generatedContent: string): string {
  const startIdx = existingContent.indexOf(MARKER_START);
  const endIdx = existingContent.indexOf(MARKER_END);

  if (startIdx === -1) {
    // No marker found — append with markers
    return existingContent + '\n\n' + MARKER_START + '\n' + generatedContent + '\n' + MARKER_END;
  }

  // Replace between markers
  return (
    existingContent.substring(0, startIdx) +
    MARKER_START + '\n' + generatedContent + '\n' + MARKER_END +
    existingContent.substring(endIdx + MARKER_END.length)
  );
}
```

### Anti-Patterns to Avoid
- **Copying code into reference files:** CONTEXT.md is explicit: pointers only (`see src/services/auth.ts:15-45`), never duplicated content
- **Monolithic question function:** Use separate category files mirroring the walkthrough pattern, not one giant askAllQuestions()
- **Hardcoded command lists:** Permission allow lists must come from scan results, not assumptions about what "a Node project" needs
- **Modifying non-SkillTrees settings:** settings.json merge must only touch SkillTrees-managed keys, never user's MCP configs or custom settings

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Terminal prompts | Custom readline/inquirer | @clack/prompts (already in project) | Consistent UX, cancel handling, accessible |
| Permission rule syntax | Custom rule format | Claude Code's `Tool(specifier)` format | Must match Claude Code's exact rule evaluation engine |
| Gitignore-style matching | Custom glob matcher | Claude Code Read/Edit rule format follows gitignore spec | Match the documented specification exactly |
| File modification detection | Custom timestamp tracking | `stat()` mtime comparison against state file timestamp | Simple, reliable, OS-native |

**Key insight:** The entire permission system must output the exact format Claude Code expects. The `allow`/`deny` arrays with `Bash(...)`, `Read(...)`, `Edit(...)` specifiers are not our format -- they are Claude Code's format. We generate, not interpret.

## Common Pitfalls

### Pitfall 1: CLAUDE.md Line Budget Overflow
**What goes wrong:** Generated CLAUDE.md exceeds 200 lines, losing Claude's attention on later content due to context compaction
**Why it happens:** Too many conventions detected, verbose section generation, no truncation logic
**How to avoid:** Hard-cap each section with line budgets. Overflow goes to `.claude/docs/` and `.claude/rules/`. Count lines during generation, not after. The redistribution phase handles empty sections (e.g., no compliance = reallocate those lines)
**Warning signs:** Any section exceeding its budget during tests

### Pitfall 2: settings.json Clobbering User Config
**What goes wrong:** Re-running SkillTrees overwrites user's manually-added MCP servers, custom settings
**Why it happens:** Writing entire settings.json from scratch instead of merging
**How to avoid:** Load existing settings.json, only modify `permissions` key (or a SkillTrees-namespaced sub-key). Preserve all other keys. Use JSON parse/stringify round-trip
**Warning signs:** Test with pre-existing settings.json containing MCP configs

### Pitfall 3: Conditional Questions Based on Stale Scan Data
**What goes wrong:** Discussion asks about databases when no DB was detected (or skips it when one was)
**Why it happens:** Not properly reading scan results to determine which conditional questions to ask
**How to avoid:** Discussion orchestrator receives full WalkthroughResult. Each category function checks relevant scan data to decide which questions to include
**Warning signs:** Questions about technologies not detected in scan

### Pitfall 4: Permission Rule Syntax Errors
**What goes wrong:** Generated rules don't match Claude Code's evaluation engine
**Why it happens:** Incorrect wildcard placement, missing space before `*`, wrong path prefix format
**How to avoid:** Follow exact documented syntax: `Bash(cmd *)` (space before `*` for word boundary), `Read(.env*)` (gitignore patterns for file rules), `Edit(/path/**)` (project-relative paths). Write explicit tests for rule format
**Warning signs:** Rules that look right but don't actually match in Claude Code

### Pitfall 5: Re-Run Detection False Positives
**What goes wrong:** Tool thinks it's a fresh run when it's a re-run (or vice versa)
**Why it happens:** Relying on file existence alone without user confirmation
**How to avoid:** CONTEXT.md specifies: always ask user. Detection signals (state file existence, CLAUDE.md markers) inform the prompt but user decides fresh vs merge
**Warning signs:** Automated re-run detection without user confirmation

### Pitfall 6: Deny Rule Security Issues
**What goes wrong:** Note from web search: as of Claude Code 1.0.93, deny rules in settings.json had bugs where they were not enforced
**Why it happens:** Upstream Claude Code bug
**How to avoid:** Generate deny rules as specified (they are the correct format and may be fixed), but also document in onboarding summary that PreToolUse hooks provide more reliable enforcement. Phase 5 hooks can add hard enforcement
**Warning signs:** Relying solely on deny rules for critical security boundaries

## Code Examples

### Discussion Orchestrator (follows walkthrough pattern)
```typescript
// src/prompts/discussion/index.ts
import * as p from '@clack/prompts';
import type { WalkthroughResult } from '../walkthrough.js';
import { askWorkflow } from './categories/workflow.js';
import { askConventions } from './categories/conventions.js';
import { askAutonomy } from './categories/autonomy.js';
import { askTribal } from './categories/tribal.js';
import { askCompliance } from './categories/compliance.js';
import type { DiscussionResult } from './types.js';

export async function runDiscussion(
  walkthrough: WalkthroughResult,
  existingState: PersistedState | null,
): Promise<DiscussionResult> {
  p.intro('SkillTrees - Context Gathering');

  // If re-run, show previous answers and ask which to update
  if (existingState?.discussionAnswers) {
    // Show summary, selective re-do
  }

  const workflow = await askWorkflow(walkthrough);
  const conventions = await askConventions(walkthrough);
  const autonomy = await askAutonomy();
  const tribal = await askTribal();
  const compliance = await askCompliance(buildComplianceHints(walkthrough));

  return { workflow, conventions, autonomy, tribal, compliance };
}
```

### Settings.json Generator (permission output format)
```typescript
// Exact output format for .claude/settings.json
{
  "permissions": {
    "allow": [
      "Bash(npm run test)",
      "Bash(npm run test *)",
      "Bash(npm run build)",
      "Bash(npm run lint)",
      "Bash(git status)",
      "Bash(git log *)",
      "Bash(git diff *)"
    ],
    "deny": [
      "Bash(rm -rf *)",
      "Bash(git push --force *)",
      "Bash(git push * --force)",
      "Bash(git reset --hard *)",
      "Bash(git clean -f *)",
      "Read(.env*)",
      "Read(*.pem)",
      "Read(*.key)",
      "Read(*.cert)",
      "Read(secrets/**)",
      "Edit(.env*)",
      "Edit(*.pem)",
      "Edit(*.key)",
      "Edit(*.lock)"
    ]
  }
}
```

### Scoped Rule File Generator
```typescript
// src/output/generators/scoped-rules.ts
// Generates .claude/rules/*.md files
function generateScopedRule(directory: string, conventions: string[]): string {
  const lines: string[] = [];
  lines.push(`# Rules for ${directory}`);
  lines.push('');
  for (const convention of conventions) {
    lines.push(`- ${convention}`);
  }
  return lines.join('\n');
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Single CLAUDE.md with everything | CLAUDE.md (<200 lines) + .claude/docs/ + .claude/rules/ | Claude Code matured | Short CLAUDE.md survives context compaction; rules/ files are scoped and persistent |
| Global permission rules only | Scoped Read/Edit rules with gitignore patterns | Claude Code permissions update | Fine-grained file access control by directory and pattern |
| Manual settings.json | Tool-generated with stack-aware defaults | SkillTrees Phase 2 | Eliminates manual permission configuration |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest ^3.0.0 |
| Config file | vitest.config.ts |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DISC-01 | Discussion orchestrator runs after scan, returns DiscussionResult | unit | `npx vitest run tests/prompts/discussion/index.test.ts -t "runs discussion"` | Wave 0 |
| DISC-02 | Workflow questions produce typed answers | unit | `npx vitest run tests/prompts/discussion/categories/workflow.test.ts` | Wave 0 |
| DISC-03 | Convention questions capture org-specific info | unit | `npx vitest run tests/prompts/discussion/categories/conventions.test.ts` | Wave 0 |
| DISC-04 | Dev process questions feed into workflow data | unit | Covered by workflow.test.ts | Wave 0 |
| DISC-05 | Autonomy boundaries captured and typed | unit | `npx vitest run tests/prompts/discussion/categories/autonomy.test.ts` | Wave 0 |
| DISC-06 | Tribal knowledge free-text captured | unit | `npx vitest run tests/prompts/discussion/categories/tribal.test.ts` | Wave 0 |
| DISC-07 | Discussion answers flow into generated files | integration | `npx vitest run tests/output/generators/integration.test.ts` | Wave 0 |
| DISC-08 | Compliance multiselect + consequence preview | unit | `npx vitest run tests/prompts/discussion/categories/compliance.test.ts` | Wave 0 |
| CLMD-01 | CLAUDE.md generated with correct sections | unit | `npx vitest run tests/output/generators/claude-md.test.ts` | Wave 0 |
| CLMD-02 | CLAUDE.md stays under 200 lines | unit | `npx vitest run tests/output/generators/claude-md.test.ts -t "under 200 lines"` | Wave 0 |
| CLMD-03 | CLAUDE.md includes overview, commands, conventions, structure, constraints | unit | Covered by claude-md.test.ts | Wave 0 |
| CLMD-04 | CLAUDE.md references skill/docs paths | unit | Covered by claude-md.test.ts | Wave 0 |
| CLMD-05 | CLAUDE.md includes git conventions as rules | unit | Covered by claude-md.test.ts | Wave 0 |
| PERM-01 | settings.json generated with valid permission format | unit | `npx vitest run tests/output/generators/settings-json.test.ts` | Wave 0 |
| PERM-02 | Permissions include detected stack commands | unit | Covered by settings-json.test.ts | Wave 0 |
| PERM-03 | Destructive operations denied | unit | `npx vitest run tests/output/generators/settings-json.test.ts -t "deny destructive"` | Wave 0 |
| PERM-04 | Sensitive files denied by default | unit | `npx vitest run tests/output/generators/settings-json.test.ts -t "deny sensitive"` | Wave 0 |
| PERM-05 | User can override permissions | unit | `npx vitest run tests/prompts/discussion/categories/permissions.test.ts` | Wave 0 |
| UX-04 | Re-run merges without clobbering | unit | `npx vitest run tests/output/merge.test.ts` | Wave 0 |
| UX-05 | Onboarding summary generated | unit | `npx vitest run tests/output/generators/onboarding.test.ts` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/prompts/discussion/index.test.ts` -- discussion orchestrator
- [ ] `tests/prompts/discussion/categories/workflow.test.ts` -- workflow questions
- [ ] `tests/prompts/discussion/categories/conventions.test.ts` -- convention questions
- [ ] `tests/prompts/discussion/categories/autonomy.test.ts` -- autonomy questions
- [ ] `tests/prompts/discussion/categories/tribal.test.ts` -- tribal knowledge
- [ ] `tests/prompts/discussion/categories/compliance.test.ts` -- compliance questions
- [ ] `tests/prompts/discussion/categories/permissions.test.ts` -- permission review UX
- [ ] `tests/output/generators/claude-md.test.ts` -- CLAUDE.md generation
- [ ] `tests/output/generators/settings-json.test.ts` -- settings.json generation
- [ ] `tests/output/generators/reference-docs.test.ts` -- .claude/docs/ generation
- [ ] `tests/output/generators/scoped-rules.test.ts` -- .claude/rules/ generation
- [ ] `tests/output/generators/onboarding.test.ts` -- onboarding summary
- [ ] `tests/output/merge.test.ts` -- idempotent merge logic
- [ ] `tests/output/generators/integration.test.ts` -- end-to-end generation from mock data

All tests follow established patterns: `vi.mock('@clack/prompts')`, `createTempRepo()` fixtures, `describe`/`it`/`expect` from Vitest.

## Open Questions

1. **`.claude/rules/` file naming convention**
   - What we know: Claude Code loads all `.md` files from `.claude/rules/` directory
   - What's unclear: Whether Claude Code supports subdirectories in `.claude/rules/` or only flat files. Whether file names affect rule scoping
   - Recommendation: Use flat `.claude/rules/` with descriptive filenames like `api-conventions.md`, `security-rules.md`. Test subdirectory support during implementation

2. **Settings.json deny rule reliability**
   - What we know: As of version 1.0.93, deny rules had enforcement bugs. Current status unknown
   - What's unclear: Whether this has been fixed in latest Claude Code versions
   - Recommendation: Generate deny rules (correct format regardless), mention in onboarding summary that hooks provide harder enforcement. Don't skip deny rules just because of a past bug

3. **Discussion question count vs user patience**
   - What we know: CONTEXT.md says 15-20 questions, tiered with conditionals
   - What's unclear: How many questions actually trigger for a typical project
   - Recommendation: Design core questions (always asked) to be 8-10, with conditionals bringing total to 15-20 for complex projects. Track count during implementation

## Sources

### Primary (HIGH confidence)
- Existing codebase: `src/prompts/walkthrough.ts`, `src/prompts/categories/*.ts`, `src/output/writer.ts`, `src/output/cleanup-tasks.ts`, `src/state/store.ts` -- established patterns for discussion UX, file generation, state management
- [Claude Code permissions docs](https://code.claude.com/docs/en/permissions) -- exact settings.json format, rule syntax, evaluation order, gitignore patterns for Read/Edit

### Secondary (MEDIUM confidence)
- [eesel.ai Claude Code settings guide](https://www.eesel.ai/blog/settings-json-claude-code) -- additional examples and context
- [GitHub issue #6631](https://github.com/anthropics/claude-code/issues/6631) -- deny rule enforcement bugs (may be fixed)

### Tertiary (LOW confidence)
- Deny rule reliability status -- based on past bug reports, current enforcement status unverified

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already in project, no new deps needed
- Architecture: HIGH -- follows established Phase 1 patterns exactly
- Pitfalls: HIGH -- well-understood from codebase analysis and Claude Code docs
- Permission format: HIGH -- verified against official Claude Code documentation
- Deny rule reliability: LOW -- past bugs documented, current status unknown

**Research date:** 2026-03-11
**Valid until:** 2026-04-11 (stable domain, project patterns well-established)
