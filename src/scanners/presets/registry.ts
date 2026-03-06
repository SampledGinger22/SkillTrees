import type { Confidence, ScanCategory, ProjectType } from '../../shared/types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { Scanner, ScanResult } from '../types.js';

export interface PresetResult {
  projectType: ProjectType;
  emphasis: Record<string, number>;
}

export class PresetScanner implements Scanner<PresetResult> {
  name = 'preset-classifier';
  category: ScanCategory = 'presets';

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(_repoRoot: string, _context: ScanContext): Promise<ScanResult<PresetResult>> {
    throw new Error('Not implemented');
  }
}
