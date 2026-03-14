/**
 * MCP server auto-detection from scan results.
 *
 * detectGitPlatform: Parses a git remote URL to identify the hosting platform.
 * detectMcpServers: Filters the curated MCP server list based on walkthrough
 * and integration answers, returning only entries whose detect() returns true.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { IntegrationAnswers, McpServerEntry } from './types.js';
import { getCuratedServerList } from './curated-list.js';

type GitPlatform = IntegrationAnswers['gitPlatform'];

/**
 * Extract the hostname from a git remote URL.
 * Handles both HTTPS and SSH formats:
 *   - https://github.com/user/repo.git
 *   - git@github.com:user/repo.git
 *   - ssh://git@gitlab.com/user/repo.git
 */
function extractHostname(remoteUrl: string): string | null {
  if (!remoteUrl) return null;

  // SSH shorthand: git@hostname:path
  const sshMatch = remoteUrl.match(/^[\w-]+@([\w.-]+):/);
  if (sshMatch) return sshMatch[1].toLowerCase();

  // Standard URL (https://, ssh://, git://)
  try {
    const url = new URL(remoteUrl);
    return url.hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Detect the git platform from a remote URL string.
 *
 * Returns the platform identifier or 'none' if no remote is provided,
 * 'other' if the platform is not recognized.
 */
export function detectGitPlatform(remoteUrl: string | undefined): GitPlatform {
  if (!remoteUrl || remoteUrl.trim() === '') return 'none';

  const hostname = extractHostname(remoteUrl);
  if (!hostname) return 'other';

  if (hostname === 'github.com') return 'github';
  if (hostname === 'gitlab.com' || hostname.includes('gitlab')) return 'gitlab';
  if (hostname === 'bitbucket.org' || hostname.includes('bitbucket')) return 'bitbucket';
  if (hostname === 'dev.azure.com' || hostname.includes('visualstudio.com')) return 'azure-devops';

  return 'other';
}

/**
 * Detect which MCP servers are relevant based on walkthrough data
 * and integration answers.
 *
 * Filters the curated server list through each entry's detect function,
 * preserving the relevance order from the curated list.
 */
export function detectMcpServers(
  walkthrough: WalkthroughResult,
  integration: IntegrationAnswers,
): McpServerEntry[] {
  return getCuratedServerList().filter((entry) => entry.detect(walkthrough, integration));
}
