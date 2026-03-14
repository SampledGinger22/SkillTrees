import type { DiscussionResult } from '../prompts/discussion/types.js';
import type { TrustLevel } from '../shared/permissions.js';
import type { IntegrationAnswers } from '../output/generators/integrations/types.js';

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
  mcpServers?: Record<string, unknown>;
  integrationAnswers?: IntegrationAnswers;
  generatedMcpJson?: boolean;
}

export const STATE_FILE = '.claude/skilltrees-state.json';
