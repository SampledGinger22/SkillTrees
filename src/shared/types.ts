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

export type SkillName =
  | 'fix-bug'
  | 'add-feature'
  | 'add-integration'
  | 'create-pr'
  | 'review-pr'
  | 'document-changes'
  | 'spec'
  | 'health';

export interface PartialPattern {
  name: string;
  description: string;
  adoptionRate: number;
  adherentFiles: string[];
  nonAdherentFiles: string[];
}
