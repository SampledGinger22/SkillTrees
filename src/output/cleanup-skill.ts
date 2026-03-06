/**
 * Generate a SKILL.md file for the /st:cleanup skill.
 */
export function generateCleanupSkill(): string {
  return `---
name: cleanup
description: Fix files that don't follow adopted code patterns
---

# /st:cleanup

Fix files that don't adhere to adopted code patterns.

## Instructions

1. Read \`.claude/cleanup-tasks.md\` to find the current cleanup checklist.
2. Pick the next unchecked file from any pattern section.
3. Open the file and apply the pattern described in the section header.
4. Mark the checkbox as done: change \`- [ ]\` to \`- [x]\`.
5. Commit the change with a descriptive message.

## Pattern Reference

### named-exports
Convert \`export default\` to named exports. Replace:
\`\`\`ts
export default function foo() {}
\`\`\`
With:
\`\`\`ts
export function foo() {}
\`\`\`

### barrel-exports
Add an \`index.ts\` file to the directory that re-exports all public modules:
\`\`\`ts
export { foo } from './foo.js';
export { bar } from './bar.js';
\`\`\`

### try-catch
Wrap async operations in try-catch blocks with proper error handling.

### functional-components
Convert React class components to functional components using hooks.

## Workflow

Run this skill repeatedly until all checkboxes in cleanup-tasks.md are checked.
Each run should fix one file and commit the change.
`;
}
