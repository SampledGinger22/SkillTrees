import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { Scanner, ScanResult } from '../types.js';

export interface TestGapResult {
  sourceFiles: number;
  testedFiles: number;
  untestedFiles: string[];
  coveragePercentage: number;
  testNamingConvention: string;
}

export class TestGapScanner implements Scanner<TestGapResult> {
  name = 'test-gap-analyzer';
  category: ScanCategory = 'testing';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return false;
  }

  async scan(_repoRoot: string, _context: ScanContext): Promise<ScanResult<TestGapResult>> {
    throw new Error('Not implemented');
  }
}
