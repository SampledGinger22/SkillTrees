// Placeholder -- will be implemented in GREEN phase

export interface DetectedPattern {
  name: string;
  description: string;
  category: string;
  applicableFiles: string[];
  adherentFiles: string[];
  nonAdherentFiles: string[];
}

export interface PartialPatternResult {
  name: string;
  description: string;
  category: string;
  adoptionRate: number;
  status: 'noise' | 'partial' | 'adopted';
  adherentFiles: string[];
  nonAdherentFiles: string[];
}

export function analyzePartialPatterns(
  _patterns: DetectedPattern[],
): PartialPatternResult[] {
  throw new Error('Not implemented');
}
