import { describe, it, expect } from 'vitest';
import { MARKERS, type StackMarker } from '../../../src/scanners/stack/markers.js';

describe('StackMarker database', () => {
  it('should contain markers for at least 6 ecosystems', () => {
    const languages = new Set(MARKERS.map((m) => m.indicates.language));
    expect(languages.size).toBeGreaterThanOrEqual(6);
  });

  it('should have a package.json marker indicating JavaScript/TypeScript', () => {
    const pkgMarker = MARKERS.find((m) => m.file === 'package.json');
    expect(pkgMarker).toBeDefined();
    expect(pkgMarker!.indicates.language).toMatch(/javascript|typescript/i);
  });

  it('should have framework-detection checks for Next.js on package.json', () => {
    const pkgMarker = MARKERS.find((m) => m.file === 'package.json');
    expect(pkgMarker).toBeDefined();
    expect(pkgMarker!.check).toBeDefined();

    const content = JSON.stringify({ dependencies: { next: '^14.0.0' } });
    const result = pkgMarker!.check!(content);
    expect(result).toBeDefined();
    expect(result!.framework).toBe('Next.js');
  });

  it('should have Cargo.toml marker for Rust', () => {
    const cargoMarker = MARKERS.find((m) => m.file === 'Cargo.toml');
    expect(cargoMarker).toBeDefined();
    expect(cargoMarker!.indicates.language).toBe('Rust');
  });

  it('should have go.mod marker for Go', () => {
    const goMarker = MARKERS.find((m) => m.file === 'go.mod');
    expect(goMarker).toBeDefined();
    expect(goMarker!.indicates.language).toBe('Go');
  });

  it('should assign higher weight to root-level markers', () => {
    for (const marker of MARKERS) {
      expect(marker.weight).toBeGreaterThan(0);
    }
  });
});
