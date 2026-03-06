import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { Scanner, ScanResult } from '../types.js';

export interface DeprecatedDep {
  name: string;
  reason: string;
  suggestion: string;
}

export interface VersionMismatch {
  name: string;
  expected: string;
  actual: string;
}

export interface PendingMigration {
  file: string;
  type: string;
}

export interface DependencyResult {
  deprecated: DeprecatedDep[];
  mismatches: VersionMismatch[];
  pendingMigrations: PendingMigration[];
}

export class DependencyScanner implements Scanner<DependencyResult> {
  name = 'dependency-analyzer';
  category: ScanCategory = 'dependencies';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return false;
  }

  async scan(_repoRoot: string, _context: ScanContext): Promise<ScanResult<DependencyResult>> {
    throw new Error('Not implemented');
  }
}
