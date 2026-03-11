import type { WalkthroughResult } from '../prompts/walkthrough.js';
import { getSensitivePatterns } from './sensitive-files.js';

export type TrustLevel = 'strict' | 'standard' | 'permissive';

export interface PermissionConfig {
  allow: string[];
  deny: string[];
}

/**
 * Universal deny list -- destructive operations denied at ALL trust levels.
 * Uses Claude Code's Bash(specifier) syntax.
 */
export const UNIVERSAL_DENY_LIST: string[] = [
  'Bash(rm -rf *)',
  'Bash(git push --force *)',
  'Bash(git push * --force)',
  'Bash(git reset --hard *)',
  'Bash(git clean -f *)',
  'Bash(DROP TABLE *)',
  'Bash(DROP DATABASE *)',
  'Bash(truncate *)',
];

/** Files that should be read-only (deny Edit but allow Read). */
const READ_ONLY_PATTERNS: string[] = [
  '*.lock',
  'docker-compose.yml',
  'Makefile',
  '.github/**',
];

/**
 * Standard trust level additions: safe git read operations and standard dev ops.
 */
const STANDARD_ALLOW: string[] = [
  'Bash(git status)',
  'Bash(git log *)',
  'Bash(git diff *)',
  'Bash(git branch *)',
  'Bash(git show *)',
];

/**
 * Permissive trust level: broad wildcards for common tool families.
 */
const PERMISSIVE_ALLOW: string[] = [
  'Bash(git *)',
  'Bash(npm *)',
  'Bash(yarn *)',
  'Bash(pnpm *)',
  'Bash(npx *)',
];

/**
 * Build permission rules from scan results, trust level, and user overrides.
 *
 * Flow:
 * 1. Start with UNIVERSAL_DENY_LIST
 * 2. Add Read()/Edit() deny rules for sensitive file patterns
 * 3. Add Edit() deny rules for read-only patterns
 * 4. Build allow list from detected commands
 * 5. Expand allow based on trust level
 * 6. Apply user additions/removals
 */
export function buildPermissions(
  scanResults: WalkthroughResult,
  trustLevel: TrustLevel,
  userAdditions: { allow: string[]; remove: string[] },
): PermissionConfig {
  // --- Deny list ---
  const deny: string[] = [...UNIVERSAL_DENY_LIST];

  // Add sensitive file deny rules (both Read and Edit)
  const sensitivePatterns = getSensitivePatterns(scanResults.stack);
  for (const pattern of sensitivePatterns) {
    deny.push(`Read(${pattern})`);
    deny.push(`Edit(${pattern})`);
  }

  // Add read-only deny rules (Edit only)
  for (const pattern of READ_ONLY_PATTERNS) {
    deny.push(`Edit(${pattern})`);
  }

  // --- Allow list ---
  const allow: string[] = [];

  // Add detected commands from scan results
  const { testCommand, buildCommand, lintCommand } = scanResults.stack;
  if (testCommand) {
    allow.push(`Bash(${testCommand})`);
    allow.push(`Bash(${testCommand} *)`);
  }
  if (buildCommand) {
    allow.push(`Bash(${buildCommand})`);
    allow.push(`Bash(${buildCommand} *)`);
  }
  if (lintCommand) {
    allow.push(`Bash(${lintCommand})`);
    allow.push(`Bash(${lintCommand} *)`);
  }

  // Expand allow based on trust level
  if (trustLevel === 'standard') {
    allow.push(...STANDARD_ALLOW);
  } else if (trustLevel === 'permissive') {
    allow.push(...STANDARD_ALLOW);
    allow.push(...PERMISSIVE_ALLOW);
  }
  // 'strict' -- no additions beyond detected commands

  // --- User overrides ---
  // Append custom allows
  for (const entry of userAdditions.allow) {
    allow.push(entry);
  }

  // Remove matching entries from deny list
  const filteredDeny = deny.filter(
    (entry) => !userAdditions.remove.includes(entry),
  );

  return { allow, deny: filteredDeny };
}
