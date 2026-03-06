import type { Confidence, ScanCategory } from '../shared/types.js';
import type { ScanContext } from '../pipeline/context.js';

export interface Scanner<TResult> {
  name: string;
  category: ScanCategory;
  appliesTo(repoRoot: string): Promise<boolean>;
  scan(repoRoot: string, context: ScanContext): Promise<ScanResult<TResult>>;
}

export interface ScanResult<T> {
  data: T;
  confidence: Confidence;
  warnings: string[];
  errors: string[];
}
