import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import type { DirectoryAnnotation } from './annotator.js';

export interface TreeNode {
  name: string;
  path: string;
  annotation: DirectoryAnnotation;
  fileCount: number;
  primaryExtensions: string[];
  children: TreeNode[];
}

export interface StructureResult {
  tree: TreeNode;
  totalFiles: number;
  totalDirectories: number;
}

export class StructureScanner implements Scanner<StructureResult> {
  name = 'structure-mapper';
  category = 'structure' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(
    _repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<StructureResult>> {
    throw new Error('Not implemented');
  }
}
