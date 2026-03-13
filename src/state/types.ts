import type { DiscussionResult } from '../prompts/discussion/types.js';
import type { TrustLevel } from '../shared/permissions.js';

export interface PersistedState {
  version: string;
  timestamp: string;
  scanResults: Record<string, unknown>;
  userOverrides: Record<string, unknown>;
  adoptedPatterns: string[];
  discussionAnswers?: DiscussionResult;
  permissionsConfig?: {
    trustLevel: TrustLevel;
    userOverrides: { allow: string[]; remove: string[] };
  };
  generatedFiles?: string[];
  generatedAgents?: string[];
  trustLevel?: 'interactive' | 'auto';
  selectedSkills?: string[];
  lastMapRefresh?: string;
  generatedMaps?: string[];
}

export const STATE_FILE = '.claude/skilltrees-state.json';
