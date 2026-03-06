import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';

export interface DependencyGraphResult {
  graph: Record<string, string[]>;
  highFanIn: Array<{ file: string; importers: number }>;
  highFanOut: Array<{ file: string; imports: number }>;
  potentialCircular: Array<[string, string]>;
}

export class DependencyGraphScanner implements Scanner<DependencyGraphResult> {
  name = 'dependency-graph';
  category = 'dependencies' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(
    _repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<DependencyGraphResult>> {
    throw new Error('Not implemented');
  }
}
