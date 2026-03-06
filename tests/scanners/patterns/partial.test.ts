import { describe, it, expect } from 'vitest';
import {
  analyzePartialPatterns,
  type DetectedPattern,
} from '../../../src/scanners/patterns/partial.js';

describe('analyzePartialPatterns', () => {
  it('classifies pattern at >70% adoption as adopted', () => {
    const patterns: DetectedPattern[] = [
      {
        name: 'barrel-exports',
        description: 'Re-exports via index.ts',
        category: 'exports',
        applicableFiles: ['a.ts', 'b.ts', 'c.ts', 'd.ts', 'e.ts'],
        adherentFiles: ['a.ts', 'b.ts', 'c.ts', 'd.ts'],
        nonAdherentFiles: ['e.ts'],
      },
    ];
    const results = analyzePartialPatterns(patterns);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('adopted');
    expect(results[0].adoptionRate).toBe(80);
  });

  it('classifies pattern at 40-70% adoption as partial', () => {
    const patterns: DetectedPattern[] = [
      {
        name: 'path-aliases',
        description: 'Uses @/ path aliases',
        category: 'imports',
        applicableFiles: ['a.ts', 'b.ts', 'c.ts', 'd.ts', 'e.ts'],
        adherentFiles: ['a.ts', 'b.ts', 'c.ts'],
        nonAdherentFiles: ['d.ts', 'e.ts'],
      },
    ];
    const results = analyzePartialPatterns(patterns);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('partial');
    expect(results[0].adoptionRate).toBe(60);
  });

  it('classifies pattern at <40% adoption as noise', () => {
    const patterns: DetectedPattern[] = [
      {
        name: 'result-types',
        description: 'Uses Result<T, E> types',
        category: 'error-handling',
        applicableFiles: ['a.ts', 'b.ts', 'c.ts', 'd.ts', 'e.ts'],
        adherentFiles: ['a.ts'],
        nonAdherentFiles: ['b.ts', 'c.ts', 'd.ts', 'e.ts'],
      },
    ];
    const results = analyzePartialPatterns(patterns);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('noise');
    expect(results[0].adoptionRate).toBe(20);
  });

  it('includes adherent and non-adherent file lists for partial and adopted', () => {
    const patterns: DetectedPattern[] = [
      {
        name: 'hooks-pattern',
        description: 'Uses React hooks',
        category: 'components',
        applicableFiles: ['a.tsx', 'b.tsx', 'c.tsx'],
        adherentFiles: ['a.tsx', 'b.tsx'],
        nonAdherentFiles: ['c.tsx'],
      },
    ];
    const results = analyzePartialPatterns(patterns);
    expect(results[0].adherentFiles).toEqual(['a.tsx', 'b.tsx']);
    expect(results[0].nonAdherentFiles).toEqual(['c.tsx']);
  });

  it('handles empty patterns array', () => {
    const results = analyzePartialPatterns([]);
    expect(results).toEqual([]);
  });

  it('handles pattern with zero applicable files', () => {
    const patterns: DetectedPattern[] = [
      {
        name: 'empty',
        description: 'No files',
        category: 'other',
        applicableFiles: [],
        adherentFiles: [],
        nonAdherentFiles: [],
      },
    ];
    const results = analyzePartialPatterns(patterns);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('noise');
    expect(results[0].adoptionRate).toBe(0);
  });
});
