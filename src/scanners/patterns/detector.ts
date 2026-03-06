// Placeholder -- will be implemented in GREEN phase
import type { ScanCategory } from '../../shared/types.js';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { PartialPatternResult } from './partial.js';

export interface PatternResult {
  patterns: PartialPatternResult[];
}

export class PatternScanner implements Scanner<PatternResult> {
  name = 'pattern-detector';
  category: ScanCategory = 'patterns';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    throw new Error('Not implemented');
  }

  async scan(
    _repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<PatternResult>> {
    throw new Error('Not implemented');
  }
}
