import type { ScanWarning } from '../shared/types.js';

export interface PipelineResult {
  scanner: string;
  category: string;
  data: unknown;
  confidence: string;
  warnings: string[];
  errors: string[];
}

export interface ScanContext {
  repoRoot: string;
  dryRun: boolean;
  results: PipelineResult[];
  warnings: ScanWarning[];
  userOverrides: Record<string, unknown>;
}

export function createScanContext(
  repoRoot: string,
  options: { dryRun?: boolean } = {},
): ScanContext {
  return {
    repoRoot,
    dryRun: options.dryRun ?? false,
    results: [],
    warnings: [],
    userOverrides: {},
  };
}
