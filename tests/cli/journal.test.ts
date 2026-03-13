import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../helpers/fixtures.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Mock picocolors to return plain strings
vi.mock('picocolors', () => ({
  default: {
    cyan: (s: string) => s,
  },
}));

import { journalCommand } from '../../src/cli/journal.js';

describe('journalCommand', () => {
  let tempDir: string;
  let consoleSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tempDir = createTempRepo({});
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanupTempRepo(tempDir);
    consoleSpy.mockRestore();
  });

  it('prints no-decisions message when directory does not exist', async () => {
    await journalCommand(tempDir);

    expect(consoleSpy).toHaveBeenCalledWith(
      'No decisions recorded. Template available at .claude/decisions/TEMPLATE.md',
    );
  });

  it('prints no-decisions message when directory is empty', async () => {
    mkdirSync(join(tempDir, '.claude', 'decisions'), { recursive: true });

    await journalCommand(tempDir);

    expect(consoleSpy).toHaveBeenCalledWith(
      'No decisions recorded. Template available at .claude/decisions/TEMPLATE.md',
    );
  });

  it('prints no-decisions message when only TEMPLATE.md exists', async () => {
    const dir = join(tempDir, '.claude', 'decisions');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'TEMPLATE.md'), '---\nid: ADR-{NNN}\n---\n');

    await journalCommand(tempDir);

    expect(consoleSpy).toHaveBeenCalledWith(
      'No decisions recorded. Template available at .claude/decisions/TEMPLATE.md',
    );
  });

  it('displays decision entries sorted by date descending', async () => {
    const dir = join(tempDir, '.claude', 'decisions');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'TEMPLATE.md'), '---\nid: ADR-{NNN}\n---\n');
    writeFileSync(
      join(dir, 'ADR-001.md'),
      '---\nid: ADR-001\ntitle: Use PostgreSQL\nstatus: accepted\ndate: 2026-01-01\ndomain: data\n---\n## Context\n',
    );
    writeFileSync(
      join(dir, 'ADR-002.md'),
      '---\nid: ADR-002\ntitle: REST over GraphQL\nstatus: proposed\ndate: 2026-02-15\ndomain: architecture\n---\n## Context\n',
    );

    await journalCommand(tempDir);

    const output = consoleSpy.mock.calls.map((c) => c[0]).join('\n');
    expect(output).toContain('Decision Journal');
    expect(output).toContain('ADR-001');
    expect(output).toContain('Use PostgreSQL');
    expect(output).toContain('ADR-002');
    expect(output).toContain('REST over GraphQL');
    // ADR-002 should appear before ADR-001 (sorted by date desc)
    const idx002 = output.indexOf('ADR-002');
    const idx001 = output.indexOf('ADR-001');
    expect(idx002).toBeLessThan(idx001);
  });
});
