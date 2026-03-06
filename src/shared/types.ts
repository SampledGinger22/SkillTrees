export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

export type ScanCategory =
  | 'stack'
  | 'git-conventions'
  | 'code-conventions'
  | 'structure'
  | 'patterns'
  | 'schema'
  | 'workflows'
  | 'dependencies'
  | 'testing'
  | 'presets';

export type ProjectType =
  | 'api'
  | 'ui-app'
  | 'cli'
  | 'data-pipeline'
  | 'library'
  | 'monorepo'
  | 'unknown';

export interface ScanWarning {
  scanner: string;
  message: string;
}

export interface PartialPattern {
  name: string;
  description: string;
  adoptionRate: number;
  adherentFiles: string[];
  nonAdherentFiles: string[];
}
