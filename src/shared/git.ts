import { simpleGit, type SimpleGit } from 'simple-git';

export function createGitClient(repoRoot: string): SimpleGit {
  return simpleGit(repoRoot);
}

export async function isGitRepo(repoRoot: string): Promise<boolean> {
  try {
    const git = simpleGit(repoRoot);
    return await git.checkIsRepo();
  } catch {
    return false;
  }
}

export const KNOWN_BOTS: string[] = [
  'dependabot[bot]',
  'renovate[bot]',
  'github-actions[bot]',
  'greenkeeper[bot]',
  'snyk-bot',
  'codecov[bot]',
  'semantic-release-bot',
  'mergify[bot]',
];
