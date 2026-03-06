import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { Scanner, ScanResult } from '../types.js';

export interface StackDetection {
  language: string;
  framework?: string;
  weight: number;
}

export interface StackResult {
  language: string;
  framework?: string;
  runtime: string;
  packageManager?: string;
  testCommand?: string;
  lintCommand?: string;
  buildCommand?: string;
  devCommand?: string;
  allDetections: StackDetection[];
  confidence: Record<string, Confidence>;
}

export class StackScanner implements Scanner<StackResult> {
  name = 'stack-detector';
  category: ScanCategory = 'stack';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(_repoRoot: string, _context: ScanContext): Promise<ScanResult<StackResult>> {
    throw new Error('Not implemented');
  }
}
