import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { simpleGit } from 'simple-git';
import { createMockGitRepo } from '../../helpers/mock-git.js';
import { GitConventionScanner } from '../../../src/scanners/conventions/git.js';
import { filterBotCommits, KNOWN_BOTS } from '../../../src/scanners/conventions/bot-filter.js';
import type { GitCommit } from '../../../src/scanners/conventions/bot-filter.js';
import { createScanContext } from '../../../src/pipeline/context.js';

describe('bot-filter', () => {
  it('filters out known bot commits', () => {
    const commits: GitCommit[] = [
      {
        hash: '1',
        author_name: 'dependabot[bot]',
        author_email: 'dep@github.com',
        message: 'bump lodash',
        date: '2026-01-01',
      },
      {
        hash: '2',
        author_name: 'Human Dev',
        author_email: 'dev@test.com',
        message: 'feat: add login',
        date: '2026-01-02',
      },
      {
        hash: '3',
        author_name: 'renovate[bot]',
        author_email: 'ren@github.com',
        message: 'update deps',
        date: '2026-01-03',
      },
    ];
    const filtered = filterBotCommits(commits);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].author_name).toBe('Human Dev');
  });

  it('exports KNOWN_BOTS with all expected bots', () => {
    expect(KNOWN_BOTS).toContain('dependabot[bot]');
    expect(KNOWN_BOTS).toContain('renovate[bot]');
    expect(KNOWN_BOTS).toContain('github-actions[bot]');
    expect(KNOWN_BOTS).toContain('allcontributors[bot]');
    expect(KNOWN_BOTS.length).toBeGreaterThanOrEqual(9);
  });
});

describe('GitConventionScanner', { timeout: 15000 }, () => {
  let scanner: GitConventionScanner;
  let repoDir: string;

  beforeEach(() => {
    scanner = new GitConventionScanner();
  });

  afterEach(() => {
    if (repoDir) {
      rmSync(repoDir, { recursive: true, force: true, maxRetries: 3 });
    }
  });

  it('has correct name and category', () => {
    expect(scanner.name).toBe('git-conventions');
    expect(scanner.category).toBe('git-conventions');
  });

  it('appliesTo returns true for git repos', async () => {
    repoDir = await createMockGitRepo({
      commits: [{ message: 'init' }],
    });
    expect(await scanner.appliesTo(repoDir)).toBe(true);
  });

  it('appliesTo returns false for non-git dirs', async () => {
    const { mkdtempSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    repoDir = mkdtempSync(join(tmpdir(), 'no-git-'));
    expect(await scanner.appliesTo(repoDir)).toBe(false);
  });

  it('detects conventional commits with HIGH confidence', async () => {
    repoDir = await createMockGitRepo({
      commits: [
        { message: 'feat: add login' },
        { message: 'fix: resolve crash' },
        { message: 'feat: add signup' },
        { message: 'docs: update readme' },
        { message: 'chore: update deps' },
      ],
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.commitFormat.pattern).toBe('conventional-commits');
    expect(result.data.commitFormat.confidence).toBe('HIGH');
  });

  it('detects ticket-prefix pattern with HIGH confidence', async () => {
    repoDir = await createMockGitRepo({
      commits: [
        { message: 'PROJ-123 add login' },
        { message: 'PROJ-456 fix crash' },
        { message: 'PROJ-789 add signup' },
        { message: 'PROJ-101 update docs' },
      ],
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.commitFormat.pattern).toBe('ticket-prefix');
    expect(result.data.commitFormat.confidence).toBe('HIGH');
  });

  it('reports MEDIUM confidence for mixed commit styles', async () => {
    repoDir = await createMockGitRepo({
      commits: [
        { message: 'feat: add login' },
        { message: 'feat: add signup' },
        { message: 'feat: add auth' },
        { message: 'random commit' },
        { message: 'another freeform' },
      ],
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.commitFormat.confidence).toBe('MEDIUM');
  });

  it('excludes bot commits from analysis', async () => {
    repoDir = await createMockGitRepo({
      commits: [
        { message: 'feat: add login' },
        { message: 'feat: add signup' },
        { message: 'feat: add auth' },
        { message: 'feat: add dashboard' },
      ],
    });
    // Add a bot commit directly
    const git = simpleGit(repoDir);
    const filePath = join(repoDir, 'bot-file.txt');
    writeFileSync(filePath, 'bot change');
    await git.add('.');
    await git.commit('chore(deps): bump lodash', {
      '--author': 'dependabot[bot] <dependabot@github.com>',
    });
    // Bot commit should not affect conventional commits detection
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.commitFormat.pattern).toBe('conventional-commits');
    expect(result.data.commitFormat.confidence).toBe('HIGH');
  });

  it('weights recent commits 3x over older ones', async () => {
    // Create repo manually with date control
    repoDir = await createMockGitRepo({
      commits: [{ message: 'init' }],
    });
    const git = simpleGit(repoDir);

    // Old commits (1 year ago) -- freeform style (3 of them)
    const oldDate = '2025-03-01T00:00:00Z';
    for (let i = 0; i < 3; i++) {
      const fp = join(repoDir, `old-${i}.txt`);
      writeFileSync(fp, `old ${i}`);
      await git.add('.');
      await git
        .env('GIT_AUTHOR_DATE', oldDate)
        .env('GIT_COMMITTER_DATE', oldDate)
        .commit(`old freeform commit ${i}`);
    }

    // Recent commits (last month) -- conventional style (2 of them, but weighted 3x = 6)
    const recentDate = new Date().toISOString();
    for (let i = 0; i < 2; i++) {
      const fp = join(repoDir, `recent-${i}.txt`);
      writeFileSync(fp, `recent ${i}`);
      await git.add('.');
      await git
        .env('GIT_AUTHOR_DATE', recentDate)
        .env('GIT_COMMITTER_DATE', recentDate)
        .commit(`feat: recent feature ${i}`);
    }

    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    // 2 recent * 3 weight = 6 vs 3 old * 1 weight = 3 (plus init)
    // Conventional should win due to recency weighting
    expect(result.data.commitFormat.pattern).toBe('conventional-commits');
  });

  it('detects branch naming patterns', async () => {
    repoDir = await createMockGitRepo({
      commits: [{ message: 'init' }],
      branches: ['feature/login', 'feature/signup', 'fix/crash'],
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.branchNaming.pattern).toMatch(/feature|prefix-based/);
    expect(result.data.branchNaming.confidence).not.toBe('LOW');
  });

  it('returns LOW confidence branch naming for minimal branches', async () => {
    repoDir = await createMockGitRepo({
      commits: [{ message: 'init' }],
    });
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.branchNaming.confidence).toBe('LOW');
  });

  it('checks for commitlint config files first', async () => {
    repoDir = await createMockGitRepo({
      commits: [{ message: 'random commit' }],
    });
    // Add .commitlintrc.json
    writeFileSync(
      join(repoDir, '.commitlintrc.json'),
      JSON.stringify({
        extends: ['@commitlint/config-conventional'],
      }),
    );
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.commitFormat.confidence).toBe('HIGH');
    expect(result.data.configFileUsed).toBe('.commitlintrc.json');
  });

  it('handles empty git history gracefully', async () => {
    // Create a bare repo with no commits
    const { mkdtempSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    repoDir = mkdtempSync(join(tmpdir(), 'empty-git-'));
    const git = simpleGit(repoDir);
    await git.init();
    await git.addConfig('user.email', 'test@test.com');
    await git.addConfig('user.name', 'Test');

    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);
    expect(result.data.commitFormat.confidence).toBe('LOW');
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});
