// Placeholder -- will be implemented in GREEN phase
import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';

export interface ConventionDetail {
  value: string;
  confidence: Confidence;
  adoptionRate?: number;
}

export interface ImportPatterns {
  barrelExports: boolean;
  pathAliases?: { adoptionRate: number; value: string };
  relativeImports?: { adoptionRate: number };
}

export interface CodeConventionResult {
  naming: ConventionDetail;
  indentation: ConventionDetail;
  quotes: ConventionDetail;
  importPatterns: ImportPatterns;
  configFilesUsed: string[];
  filesAnalyzed: number;
}

export class CodeConventionScanner implements Scanner<CodeConventionResult> {
  name = 'code-conventions';
  category: ScanCategory = 'code-conventions';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    throw new Error('Not implemented');
  }

  async scan(
    _repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<CodeConventionResult>> {
    throw new Error('Not implemented');
  }
}
