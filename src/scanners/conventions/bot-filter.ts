export interface GitCommit {
  hash: string;
  author_name: string;
  author_email: string;
  message: string;
  date: string; // ISO 8601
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
  'allcontributors[bot]',
];

export function filterBotCommits(commits: GitCommit[]): GitCommit[] {
  return commits.filter((commit) => {
    const authorLower = commit.author_name.toLowerCase();
    const emailLower = commit.author_email.toLowerCase();
    return !KNOWN_BOTS.some(
      (bot) =>
        authorLower.includes(bot.toLowerCase()) ||
        emailLower.includes(bot.toLowerCase()),
    );
  });
}
