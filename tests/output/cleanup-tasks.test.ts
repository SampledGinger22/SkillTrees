import { describe, it, expect } from 'vitest';
import { generateCleanupTasks } from '../../src/output/cleanup-tasks.js';
import { generateCleanupSkill } from '../../src/output/cleanup-skill.js';
import type { PartialPattern } from '../../src/shared/types.js';

describe('generateCleanupTasks', () => {
  it('creates markdown checklist with non-adherent files for each adopted pattern', () => {
    const patterns: PartialPattern[] = [
      {
        name: 'named-exports',
        description: 'Prefers named exports over default exports',
        adoptionRate: 85,
        adherentFiles: ['src/a.ts', 'src/b.ts'],
        nonAdherentFiles: ['src/c.ts', 'src/d.ts'],
      },
      {
        name: 'barrel-exports',
        description: 'Re-exports via index.ts barrel files',
        adoptionRate: 60,
        adherentFiles: ['src/utils'],
        nonAdherentFiles: ['src/services'],
      },
    ];

    const markdown = generateCleanupTasks(patterns);

    expect(markdown).toContain('# Cleanup Tasks');
    expect(markdown).toContain('## Pattern: named-exports');
    expect(markdown).toContain('85%');
    expect(markdown).toContain('- [ ] src/c.ts');
    expect(markdown).toContain('- [ ] src/d.ts');
    expect(markdown).toContain('## Pattern: barrel-exports');
    expect(markdown).toContain('- [ ] src/services');
  });

  it('returns empty content for no patterns', () => {
    const markdown = generateCleanupTasks([]);
    expect(markdown).toContain('# Cleanup Tasks');
    expect(markdown).toContain('No cleanup tasks');
  });
});

describe('generateCleanupSkill', () => {
  it('creates a valid SKILL.md for /st:cleanup', () => {
    const content = generateCleanupSkill();

    expect(content).toContain('name: cleanup');
    expect(content).toContain('cleanup-tasks.md');
    expect(content).toContain('---');
  });
});
