/**
 * Per-agent tool allowlists.
 *
 * Engineer and tester get full tools (can write code).
 * All other agents get read-only tools (review/analyze only).
 */

import type { AgentName } from '../../../shared/types.js';

const READ_ONLY_TOOLS = ['Read', 'Glob', 'Grep', 'Bash'] as const;
const FULL_TOOLS = ['Read', 'Glob', 'Grep', 'Bash', 'Write', 'Edit'] as const;

export const AGENT_TOOLS: Record<AgentName, string[]> = {
  'engineer': [...FULL_TOOLS],
  'tester': [...FULL_TOOLS],
  'qa': [...READ_ONLY_TOOLS],
  'security': [...READ_ONLY_TOOLS],
  'tpm': [...READ_ONLY_TOOLS],
  'support': [...READ_ONLY_TOOLS],
  'pr-reviewer': [...READ_ONLY_TOOLS],
  'adversarial': [...READ_ONLY_TOOLS],
  'pr-feedback': [...FULL_TOOLS],
};
