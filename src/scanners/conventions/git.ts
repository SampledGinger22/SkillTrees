// Placeholder -- will be implemented in GREEN phase
import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';

export interface CommitFormatResult {
  pattern: string;
  description: string;
  examples: string[];
  regex?: string;
  confidence: Confidence;
}

export interface BranchNamingResult {
  pattern: string;
  description: string;
  examples: string[];
  confidence: Confidence;
}

export interface GitConventionResult {
  commitFormat: CommitFormatResult;
  branchNaming: BranchNamingResult;
  configFileUsed?: string;
}

export class GitConventionScanner
  implements Scanner<GitConventionResult>
{
  name = 'git-conventions';
  category: ScanCategory = 'git-conventions';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    throw new Error('Not implemented');
  }

  async scan(
    _repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<GitConventionResult>> {
    throw new Error('Not implemented');
  }
}
