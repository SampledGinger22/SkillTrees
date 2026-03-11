/**
 * Scoped rule file generator for .claude/rules/ directory.
 *
 * Produces short, high-priority per-directory constraint files derived
 * from code conventions and structure scan results. These survive
 * context compaction better than CLAUDE.md entries.
 */

import type { WalkthroughResult } from '../../prompts/walkthrough.js';
import type { TreeNode } from '../../scanners/structure/tree.js';

interface GeneratedFile {
  path: string;
  content: string;
}

/**
 * Map of directory annotation purposes to rule generators.
 * Each generator returns bullet-point rules relevant to that directory type.
 */
const RULE_GENERATORS: Record<
  string,
  (dirPath: string, walkthrough: WalkthroughResult) => string[]
> = {
  'API routes/endpoints': (_dirPath, walkthrough) => {
    const rules: string[] = [];
    rules.push('- All API handlers must return typed responses');
    rules.push('- Error responses must use consistent error format');
    rules.push('- Validate all input parameters before processing');
    if (walkthrough.codeConventions.naming.value === 'camelCase') {
      rules.push('- Use camelCase for route handler function names');
    }
    return rules;
  },

  'Business logic services': (_dirPath, walkthrough) => {
    const rules: string[] = [];
    rules.push('- Services must not import directly from API/controller layer');
    rules.push('- Keep business logic pure where possible');
    rules.push('- All public methods must have clear input/output types');
    if (walkthrough.codeConventions.importPatterns.barrelExports) {
      rules.push('- Export through barrel file (index.ts)');
    }
    return rules;
  },

  'Data models': (_dirPath, walkthrough) => {
    const rules: string[] = [];
    rules.push('- Models define data shape only, no business logic');
    rules.push('- All fields must have explicit types');
    if (walkthrough.codeConventions.naming.value === 'camelCase') {
      rules.push('- Use camelCase for field names');
    }
    return rules;
  },

  'UI components': (_dirPath, _walkthrough) => {
    const rules: string[] = [];
    rules.push('- Components must be self-contained with typed props');
    rules.push('- Avoid direct API calls; use service layer or hooks');
    rules.push('- Keep component files focused on rendering');
    return rules;
  },

  'Test files': (_dirPath, _walkthrough) => {
    const rules: string[] = [];
    rules.push('- Use describe/it pattern for test organization');
    rules.push('- Each test must be independent (no shared mutable state)');
    rules.push('- Name tests descriptively: "should [expected behavior] when [condition]"');
    return rules;
  },

  'Utility functions': (_dirPath, _walkthrough) => {
    const rules: string[] = [];
    rules.push('- Utility functions must be pure where possible');
    rules.push('- Each utility must have a clear, single responsibility');
    rules.push('- Export through barrel file for clean imports');
    return rules;
  },

  'Database schema (ORM)': (_dirPath, _walkthrough) => {
    const rules: string[] = [];
    rules.push('- Schema changes require a migration');
    rules.push('- All migrations must be backward-compatible');
    rules.push('- Add indexes for frequently queried fields');
    return rules;
  },

  'Configuration files': (_dirPath, _walkthrough) => {
    const rules: string[] = [];
    rules.push('- Never commit secrets or credentials');
    rules.push('- Use environment variables for environment-specific values');
    rules.push('- Document all configuration options');
    return rules;
  },
};

/**
 * Collect annotated directories from structure tree that have rule generators.
 */
function collectRuleTargets(
  tree: TreeNode,
  walkthrough: WalkthroughResult,
): Array<{ path: string; purpose: string; rules: string[] }> {
  const targets: Array<{ path: string; purpose: string; rules: string[] }> = [];

  function walk(node: TreeNode, depth: number): void {
    if (depth > 0 && depth <= 2) {
      const generator = RULE_GENERATORS[node.annotation.purpose];
      if (generator) {
        const rules = generator(node.path, walkthrough);
        if (rules.length > 0) {
          targets.push({
            path: node.path,
            purpose: node.annotation.purpose,
            rules,
          });
        }
      }
    }
    for (const child of node.children) {
      walk(child, depth + 1);
    }
  }

  walk(tree, 0);
  return targets;
}

/**
 * Generate scoped rule files for .claude/rules/ from walkthrough results.
 *
 * Returns an array of { path, content } tuples. Only generates rules for
 * directories where conventions were detected. Each rule file is concise
 * (title + 3-7 bullet points, under 15 lines).
 */
export function generateScopedRules(walkthrough: WalkthroughResult): GeneratedFile[] {
  const targets = collectRuleTargets(walkthrough.structure.tree, walkthrough);

  return targets.map((target) => {
    const safeName = target.path.replace(/\//g, '-').replace(/^-/, '');
    const lines: string[] = [];
    lines.push(`# Rules for ${target.path}/`);
    lines.push('');
    for (const rule of target.rules) {
      lines.push(rule);
    }

    return {
      path: `.claude/rules/${safeName}.md`,
      content: lines.join('\n'),
    };
  });
}
