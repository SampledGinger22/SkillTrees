import { describe, it, expect } from 'vitest';
import {
  detectGitPlatform,
  detectMcpServers,
} from '../../../../src/output/generators/integrations/detection.js';
import type { IntegrationAnswers } from '../../../../src/output/generators/integrations/types.js';
import { makeWalkthrough } from '../skills/fixtures.js';

describe('detectGitPlatform', () => {
  it('detects GitHub from HTTPS remote URL', () => {
    expect(detectGitPlatform('https://github.com/user/repo.git')).toBe('github');
  });

  it('detects GitHub from SSH remote URL', () => {
    expect(detectGitPlatform('git@github.com:user/repo.git')).toBe('github');
  });

  it('detects GitLab from HTTPS remote URL', () => {
    expect(detectGitPlatform('https://gitlab.com/user/repo.git')).toBe('gitlab');
  });

  it('detects GitLab from SSH remote URL', () => {
    expect(detectGitPlatform('git@gitlab.com:user/repo.git')).toBe('gitlab');
  });

  it('detects self-hosted GitLab from URL containing gitlab', () => {
    expect(detectGitPlatform('https://gitlab.mycompany.com/team/repo.git')).toBe('gitlab');
  });

  it('detects Bitbucket from HTTPS remote URL', () => {
    expect(detectGitPlatform('https://bitbucket.org/user/repo.git')).toBe('bitbucket');
  });

  it('detects Bitbucket from SSH remote URL', () => {
    expect(detectGitPlatform('git@bitbucket.org:user/repo.git')).toBe('bitbucket');
  });

  it('detects Azure DevOps from dev.azure.com URL', () => {
    expect(detectGitPlatform('https://dev.azure.com/org/project/_git/repo')).toBe('azure-devops');
  });

  it('detects Azure DevOps from visualstudio.com URL', () => {
    expect(detectGitPlatform('https://org.visualstudio.com/project/_git/repo')).toBe(
      'azure-devops',
    );
  });

  it('detects Azure DevOps from SSH with vs-ssh.visualstudio.com', () => {
    expect(detectGitPlatform('git@vs-ssh.visualstudio.com:v3/org/project/repo')).toBe(
      'azure-devops',
    );
  });

  it('returns other for unknown remote URL', () => {
    expect(detectGitPlatform('https://custom-git.example.com/repo.git')).toBe('other');
  });

  it('returns none for empty string', () => {
    expect(detectGitPlatform('')).toBe('none');
  });

  it('returns none for undefined', () => {
    expect(detectGitPlatform(undefined)).toBe('none');
  });
});

describe('detectMcpServers', () => {
  const wt = makeWalkthrough();
  const baseIntegration: IntegrationAnswers = {
    gitPlatform: 'none',
    ticketingSystem: 'none',
    reviewTools: [],
    additionalServers: [],
    prFeedbackEnabled: false,
  };

  it('returns empty array when no servers match', () => {
    const result = detectMcpServers(wt, baseIntegration);
    expect(result).toEqual([]);
  });

  it('returns github entry when gitPlatform is github', () => {
    const result = detectMcpServers(wt, { ...baseIntegration, gitPlatform: 'github' });
    expect(result.length).toBeGreaterThanOrEqual(1);
    expect(result.some((e) => e.name === 'GitHub')).toBe(true);
  });

  it('returns atlassian entry when ticketingSystem is jira', () => {
    const result = detectMcpServers(wt, { ...baseIntegration, ticketingSystem: 'jira' });
    expect(result.length).toBeGreaterThanOrEqual(1);
    expect(result.some((e) => e.name === 'Atlassian')).toBe(true);
  });

  it('returns both github and atlassian when both match', () => {
    const result = detectMcpServers(wt, {
      ...baseIntegration,
      gitPlatform: 'github',
      ticketingSystem: 'jira',
    });
    expect(result.some((e) => e.name === 'GitHub')).toBe(true);
    expect(result.some((e) => e.name === 'Atlassian')).toBe(true);
  });

  it('preserves relevance order of curated list in results', () => {
    const result = detectMcpServers(wt, {
      ...baseIntegration,
      gitPlatform: 'github',
      ticketingSystem: 'jira',
    });
    const names = result.map((e) => e.name);
    const githubIdx = names.indexOf('GitHub');
    const atlassianIdx = names.indexOf('Atlassian');
    expect(githubIdx).toBeLessThan(atlassianIdx);
  });

  it('returns gitlab entry when gitPlatform is gitlab', () => {
    const result = detectMcpServers(wt, { ...baseIntegration, gitPlatform: 'gitlab' });
    expect(result.some((e) => e.name === 'GitLab')).toBe(true);
  });

  it('returns linear entry when ticketingSystem is linear', () => {
    const result = detectMcpServers(wt, { ...baseIntegration, ticketingSystem: 'linear' });
    expect(result.some((e) => e.name === 'Linear')).toBe(true);
  });

  it('returns postgres entry when stack has prisma', () => {
    const pgWt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        framework: 'Express',
        runtime: 'Node.js',
        packageManager: 'npm',
        allDetections: [{ language: 'TypeScript', framework: 'Prisma', weight: 1 }],
        confidence: {},
      },
    });
    const result = detectMcpServers(pgWt, baseIntegration);
    expect(result.some((e) => e.name === 'PostgreSQL')).toBe(true);
  });

  it('does not include sentry (user-suggested only) in auto-detection', () => {
    const result = detectMcpServers(wt, {
      ...baseIntegration,
      gitPlatform: 'github',
      ticketingSystem: 'jira',
    });
    expect(result.some((e) => e.name === 'Sentry')).toBe(false);
  });
});
