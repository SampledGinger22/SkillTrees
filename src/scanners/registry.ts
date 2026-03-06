import type { Scanner } from './types.js';
import type { ScanCategory } from '../shared/types.js';

export class ScannerRegistry {
  private scanners: Map<string, Scanner<unknown>> = new Map();

  register(scanner: Scanner<unknown>): void {
    if (this.scanners.has(scanner.name)) {
      throw new Error(
        `Scanner "${scanner.name}" is already registered`,
      );
    }
    this.scanners.set(scanner.name, scanner);
  }

  getAll(): Scanner<unknown>[] {
    return Array.from(this.scanners.values());
  }

  async getApplicable(repoRoot: string): Promise<Scanner<unknown>[]> {
    const results: Scanner<unknown>[] = [];
    for (const scanner of this.scanners.values()) {
      if (await scanner.appliesTo(repoRoot)) {
        results.push(scanner);
      }
    }
    return results;
  }

  getByCategory(category: ScanCategory): Scanner<unknown>[] {
    return Array.from(this.scanners.values()).filter(
      (s) => s.category === category,
    );
  }
}
