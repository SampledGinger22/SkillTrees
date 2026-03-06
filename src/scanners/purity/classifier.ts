import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';

export interface ModuleClassification {
  file: string;
  classification: 'pure' | 'effectful';
  reasons: string[];
}

export interface PurityResult {
  modules: ModuleClassification[];
  summary: {
    pure: number;
    effectful: number;
    percentage: number;
  };
}

export class PurityScanner implements Scanner<PurityResult> {
  name = 'purity-classifier';
  category = 'dependencies' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(
    _repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<PurityResult>> {
    throw new Error('Not implemented');
  }
}
