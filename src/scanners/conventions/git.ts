import type { Confidence, ScanCategory } from '../../shared/types.js';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { isGitRepo, createGitClient } from '../../shared/git.js';
import { fileExists, readFileContent } from '../../shared/fs.js';
import { filterBotCommits, type GitCommit } from './bot-filter.js';
import { join } from 'node:path';

export interface CommitFormatResult {
  pattern: string;
  description: string;
  examples: string[];
  regex?: string;
  confidence: Confidence;
}

export interface BranchNamingResult {
  pattern: string;
  description: string;
  examples: string[];
  confidence: Confidence;
}

export interface GitConventionResult {
  commitFormat: CommitFormatResult;
  branchNaming: BranchNamingResult;
  configFileUsed?: string;
}

const COMMIT_PATTERNS: {
  name: string;
  regex: RegExp;
  description: string;
}[] = [
  {
    name: 'conventional-commits',
    regex: /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\(.+\))?: .+/,
    description: 'Conventional Commits (type(scope): description)',
  },
  {
    name: 'ticket-prefix',
    regex: /^[A-Z]+-\d+ .+/,
    description: 'Ticket prefix (PROJ-123 description)',
  },
  {
    name: 'gitmoji',
    regex: /^(:[a-z_]+: .+|[\u{1F300}-\u{1FAFF}])/u,
    description: 'Gitmoji (emoji-prefixed commits)',
  },
];

const COMMITLINT_CONFIG_FILES = [
  '.commitlintrc',
  '.commitlintrc.json',
  '.commitlintrc.yml',
  '.commitlintrc.yaml',
  '.commitlintrc.js',
  '.commitlintrc.cjs',
  '.czrc',
  '.cz.json',
];

const BRANCH_PREFIX_REGEX = /^(feature|fix|hotfix|release|bugfix|chore|docs|refactor|test|ci|build)\/.+/;
const IGNORED_BRANCHES = new Set(['HEAD', 'main', 'master', 'develop', 'dev', 'staging', 'production']);

function sixMonthsAgo(): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - 6);
  return d;
}

function classifyConfidence(percentage: number): Confidence {
  if (percentage > 70) return 'HIGH';
  if (percentage >= 40) return 'MEDIUM';
  return 'LOW';
}

export class GitConventionScanner implements Scanner<GitConventionResult> {
  name = 'git-conventions';
  category: ScanCategory = 'git-conventions';

  async appliesTo(repoRoot: string): Promise<boolean> {
    return isGitRepo(repoRoot);
  }

  async scan(
    repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<GitConventionResult>> {
    const warnings: string[] = [];
    const errors: string[] = [];

    // 1. Check config files first
    const configResult = await this.checkConfigFiles(repoRoot);

    // 2. Analyze commit history
    const commitResult = await this.analyzeCommits(repoRoot, warnings);

    // 3. Analyze branch naming
    const branchResult = await this.analyzeBranches(repoRoot);

    // Use config file result if found (HIGH confidence override)
    const commitFormat = configResult
      ? {
          ...commitResult,
          pattern: configResult.pattern,
          description: configResult.description,
          confidence: 'HIGH' as Confidence,
        }
      : commitResult;

    const overallConfidence = this.calculateOverallConfidence(
      commitFormat.confidence,
      branchResult.confidence,
    );

    return {
      data: {
        commitFormat,
        branchNaming: branchResult,
        configFileUsed: configResult?.configFile,
      },
      confidence: overallConfidence,
      warnings,
      errors,
    };
  }

  private async checkConfigFiles(
    repoRoot: string,
  ): Promise<{ pattern: string; description: string; configFile: string } | null> {
    for (const configFile of COMMITLINT_CONFIG_FILES) {
      const fullPath = join(repoRoot, configFile);
      if (await fileExists(fullPath)) {
        const content = await readFileContent(fullPath);
        if (content) {
          // Try to detect what convention the config enforces
          if (
            content.includes('conventional') ||
            content.includes('@commitlint/config-conventional')
          ) {
            return {
              pattern: 'conventional-commits',
              description: 'Conventional Commits (enforced by config)',
              configFile,
            };
          }
          // Generic config found
          return {
            pattern: 'configured',
            description: `Commit convention configured via ${configFile}`,
            configFile,
          };
        }
      }
    }
    return null;
  }

  private async analyzeCommits(
    repoRoot: string,
    warnings: string[],
  ): Promise<CommitFormatResult> {
    const git = createGitClient(repoRoot);

    let rawCommits: GitCommit[];
    try {
      const log = await git.log({ maxCount: 200 });
      rawCommits = log.all.map((entry) => ({
        hash: entry.hash,
        author_name: entry.author_name,
        author_email: entry.author_email,
        message: entry.message,
        date: entry.date,
      }));
    } catch {
      warnings.push('No git commit history found');
      return {
        pattern: 'freeform',
        description: 'No commit history to analyze',
        examples: [],
        confidence: 'LOW',
      };
    }

    if (rawCommits.length === 0) {
      warnings.push('No git commits found in history');
      return {
        pattern: 'freeform',
        description: 'No commit history to analyze',
        examples: [],
        confidence: 'LOW',
      };
    }

    // Filter bot commits
    const commits = filterBotCommits(rawCommits);

    if (commits.length === 0) {
      warnings.push('All commits are from bots');
      return {
        pattern: 'freeform',
        description: 'No human commits to analyze',
        examples: [],
        confidence: 'LOW',
      };
    }

    // Apply recency weighting
    const cutoff = sixMonthsAgo();
    const weightedCounts = new Map<string, number>();
    const examples = new Map<string, string[]>();

    let totalWeight = 0;

    for (const commit of commits) {
      const commitDate = new Date(commit.date);
      const weight = commitDate >= cutoff ? 3 : 1;
      totalWeight += weight;

      let matched = false;
      for (const pattern of COMMIT_PATTERNS) {
        if (pattern.regex.test(commit.message)) {
          weightedCounts.set(
            pattern.name,
            (weightedCounts.get(pattern.name) ?? 0) + weight,
          );
          const exList = examples.get(pattern.name) ?? [];
          if (exList.length < 3) exList.push(commit.message);
          examples.set(pattern.name, exList);
          matched = true;
          break;
        }
      }

      if (!matched) {
        weightedCounts.set(
          'freeform',
          (weightedCounts.get('freeform') ?? 0) + weight,
        );
        const exList = examples.get('freeform') ?? [];
        if (exList.length < 3) exList.push(commit.message);
        examples.set('freeform', exList);
      }
    }

    // Find dominant pattern
    let dominantPattern = 'freeform';
    let dominantCount = 0;
    for (const [pattern, count] of weightedCounts) {
      if (count > dominantCount) {
        dominantCount = count;
        dominantPattern = pattern;
      }
    }

    const percentage = (dominantCount / totalWeight) * 100;
    const confidence = classifyConfidence(percentage);

    const patternDef = COMMIT_PATTERNS.find((p) => p.name === dominantPattern);

    return {
      pattern: dominantPattern,
      description: patternDef?.description ?? 'Freeform commit messages',
      examples: examples.get(dominantPattern) ?? [],
      regex: patternDef?.regex.source,
      confidence,
    };
  }

  private async analyzeBranches(repoRoot: string): Promise<BranchNamingResult> {
    const git = createGitClient(repoRoot);

    let branchNames: string[];
    try {
      const branches = await git.branch(['-a']);
      branchNames = branches.all.filter((b) => {
        const name = b.replace(/^remotes\/origin\//, '');
        return !IGNORED_BRANCHES.has(name) && !name.startsWith('remotes/');
      });
    } catch {
      return {
        pattern: 'unknown',
        description: 'Could not read branches',
        examples: [],
        confidence: 'LOW',
      };
    }

    if (branchNames.length === 0) {
      return {
        pattern: 'unknown',
        description: 'No feature branches found',
        examples: [],
        confidence: 'LOW',
      };
    }

    // Classify branches by prefix pattern
    const prefixBranches = branchNames.filter((b) =>
      BRANCH_PREFIX_REGEX.test(b),
    );
    const prefixPercentage =
      branchNames.length > 0
        ? (prefixBranches.length / branchNames.length) * 100
        : 0;

    if (prefixPercentage >= 40) {
      // Count prefix types
      const prefixCounts = new Map<string, number>();
      for (const b of prefixBranches) {
        const prefix = b.split('/')[0];
        prefixCounts.set(prefix, (prefixCounts.get(prefix) ?? 0) + 1);
      }

      const prefixes = [...prefixCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([p]) => `${p}/*`);

      return {
        pattern: 'prefix-based',
        description: `Branch naming: ${prefixes.join(', ')}`,
        examples: prefixBranches.slice(0, 3),
        confidence: classifyConfidence(prefixPercentage),
      };
    }

    return {
      pattern: 'mixed',
      description: 'No consistent branch naming convention',
      examples: branchNames.slice(0, 3),
      confidence: 'LOW',
    };
  }

  private calculateOverallConfidence(
    commit: Confidence,
    branch: Confidence,
  ): Confidence {
    const levels: Record<Confidence, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };
    const avg = (levels[commit] + levels[branch]) / 2;
    if (avg >= 2.5) return 'HIGH';
    if (avg >= 1.5) return 'MEDIUM';
    return 'LOW';
  }
}
