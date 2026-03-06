import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';

export interface SchemaModel {
  name: string;
  fields: Array<{ name: string; type: string }>;
  relationships: Array<{ target: string; type: 'one-to-one' | 'one-to-many' | 'many-to-many' }>;
}

export interface SchemaResult {
  orm: string;
  models: SchemaModel[];
}

export class SchemaScanner implements Scanner<SchemaResult> {
  name = 'schema-detector';
  category = 'schema' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    throw new Error('Not implemented');
  }

  async scan(
    _repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<SchemaResult>> {
    throw new Error('Not implemented');
  }
}
