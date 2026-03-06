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
  patterns: DetectedPattern[],
): PartialPatternResult[] {
  return patterns.map((pattern) => {
    const total = pattern.applicableFiles.length;
    const adherent = pattern.adherentFiles.length;
    const adoptionRate = total > 0 ? Math.round((adherent / total) * 100) : 0;

    let status: 'noise' | 'partial' | 'adopted';
    if (adoptionRate > 70) {
      status = 'adopted';
    } else if (adoptionRate >= 40) {
      status = 'partial';
    } else {
      status = 'noise';
    }

    return {
      name: pattern.name,
      description: pattern.description,
      category: pattern.category,
      adoptionRate,
      status,
      adherentFiles: pattern.adherentFiles,
      nonAdherentFiles: pattern.nonAdherentFiles,
    };
  });
}
