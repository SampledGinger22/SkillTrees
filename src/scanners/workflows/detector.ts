import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';

export interface RouteInfo {
  method: string;
  path: string;
  handler: string;
  file: string;
}

export interface WorkflowResult {
  frameworkType: string;
  routes: RouteInfo[];
}

export class WorkflowScanner implements Scanner<WorkflowResult> {
  name = 'workflow-detector';
  category = 'workflows' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    throw new Error('Not implemented');
  }

  async scan(
    _repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<WorkflowResult>> {
    throw new Error('Not implemented');
  }
}
