import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { simpleGit } from 'simple-git';

export interface MockCommit {
  message: string;
  author?: string;
  date?: string;
}

export interface MockGitOptions {
  commits?: MockCommit[];
  branches?: string[];
}

/**
 * Create a temporary git repo with specified commits and branches.
 */
export async function createMockGitRepo(
  options: MockGitOptions = {},
): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 'skilltrees-git-test-'));
  const git = simpleGit(dir);

  await git.init();
  await git.addConfig('user.email', 'test@skilltrees.dev');
  await git.addConfig('user.name', 'Test User');

  // Create commits
  if (options.commits && options.commits.length > 0) {
    for (const commit of options.commits) {
      const filePath = join(dir, `file-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`);
      const { writeFileSync } = await import('node:fs');
      writeFileSync(filePath, `commit: ${commit.message}\n`);
      await git.add('.');

      const commitOptions: string[] = [];
      if (commit.author) {
        commitOptions.push(`--author="${commit.author} <${commit.author}@test.dev>"`);
      }
      if (commit.date) {
        await git.env('GIT_AUTHOR_DATE', commit.date);
        await git.env('GIT_COMMITTER_DATE', commit.date);
      }

      await git.commit(commit.message);
    }
  }

  // Create branches
  if (options.branches && options.branches.length > 0) {
    for (const branch of options.branches) {
      await git.checkoutLocalBranch(branch);
    }
    // Return to main/master
    await git.checkout('master').catch(() => git.checkout('main'));
  }

  return dir;
}
