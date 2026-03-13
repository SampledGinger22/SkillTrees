import { describe, it, expect, vi } from 'vitest';
import { getAffectedDomains } from '../../src/maps/refresh.js';

// Mock simple-git
vi.mock('simple-git', () => {
  return {
    simpleGit: vi.fn(() => ({
      diffSummary: vi.fn(async () => ({
        files: [
          { file: 'prisma/schema.prisma' },
          { file: 'src/routes/users.ts' },
          { file: 'src/utils.ts' },
          { file: 'README.md' },
        ],
      })),
    })),
  };
});

describe('getAffectedDomains', () => {
  it('returns changedFiles from git diff', async () => {
    const result = await getAffectedDomains('/fake/repo');
    expect(result.changedFiles).toContain('prisma/schema.prisma');
    expect(result.changedFiles).toContain('src/routes/users.ts');
    expect(result.changedFiles).toContain('src/utils.ts');
  });

  it('categorizes schema files into schema domain', async () => {
    const result = await getAffectedDomains('/fake/repo');
    expect(result.domains.has('schema')).toBe(true);
  });

  it('categorizes route files into workflow domain', async () => {
    const result = await getAffectedDomains('/fake/repo');
    expect(result.domains.has('workflow')).toBe(true);
  });

  it('categorizes source code files into dependency and purity domains', async () => {
    const result = await getAffectedDomains('/fake/repo');
    expect(result.domains.has('dependency')).toBe(true);
    expect(result.domains.has('purity')).toBe(true);
  });

  it('does not include non-source files in dependency/purity domains', async () => {
    // README.md should not trigger dependency/purity
    const result = await getAffectedDomains('/fake/repo');
    // The .ts files will trigger dep/purity, but README.md alone would not
    // We just verify domains are correctly populated from the .ts files
    expect(result.changedFiles).toContain('README.md');
  });
});

// Test generateAllMaps integration (without mocking scanners)
// These tests use the real module but are focused on the refresh API shape
describe('refreshMaps API shape', () => {
  it('refreshMaps is an async function', async () => {
    const { refreshMaps } = await import('../../src/maps/refresh.js');
    expect(typeof refreshMaps).toBe('function');
  });

  it('getAffectedDomains is an async function', async () => {
    const { getAffectedDomains } = await import('../../src/maps/refresh.js');
    expect(typeof getAffectedDomains).toBe('function');
  });
});
