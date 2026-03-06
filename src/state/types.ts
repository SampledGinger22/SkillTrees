export interface PersistedState {
  version: string;
  timestamp: string;
  scanResults: Record<string, unknown>;
  userOverrides: Record<string, unknown>;
  adoptedPatterns: string[];
}

export const STATE_FILE = '.claude/skilltrees-state.json';
