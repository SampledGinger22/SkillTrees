import type { Confidence } from '../../shared/types.js';

export interface DirectoryAnnotation {
  purpose: string;
  confidence: Confidence;
}

export function annotateDirectory(
  _dirName: string,
  _contents: string[],
  _parentPath: string,
): DirectoryAnnotation {
  throw new Error('Not implemented');
}
