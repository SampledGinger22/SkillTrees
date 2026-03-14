/**
 * Curated list of known MCP server templates.
 *
 * Follows the TECH_ENTRIES detect/template pattern from best-practices.
 * Entries are relevance-ordered: git platforms first, then ticketing,
 * monitoring, database, and communication.
 *
 * For stdio commands on Windows, the command should be `cmd` with
 * args `['/c', 'npx', '-y', ...]` per Pitfall 5 in RESEARCH.md.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { IntegrationAnswers, McpServerConfig, McpServerEntry } from './types.js';

/**
 * Check if walkthrough stack references a postgres-related technology
 * (postgres, prisma, typeorm, etc.).
 */
function hasPostgresRelatedTech(walkthrough: WalkthroughResult): boolean {
  const framework = (walkthrough.stack.framework ?? '').toLowerCase();
  const detections = walkthrough.stack.allDetections ?? [];

  const keywords = ['postgres', 'prisma', 'typeorm', 'sequelize', 'knex', 'pg'];
  if (keywords.some((kw) => framework.includes(kw))) return true;

  for (const d of detections) {
    const fw = (d.framework ?? '').toLowerCase();
    if (keywords.some((kw) => fw.includes(kw))) return true;
  }

  return false;
}

/**
 * MCP server entries keyed by identifier.
 * Detection and template pairs for each known MCP server.
 */
export const MCP_SERVER_ENTRIES: Record<string, McpServerEntry> = {
  github: {
    name: 'GitHub',
    description: 'GitHub repository operations, PRs, issues, reviews',
    detect: (_wt: WalkthroughResult, intg: IntegrationAnswers) => intg.gitPlatform === 'github',
    template: () => ({
      type: 'http' as const,
      url: 'https://api.githubcopilot.com/mcp/',
    }),
    testCommand: 'claude mcp list',
  },
  gitlab: {
    name: 'GitLab',
    description: 'GitLab repository operations, merge requests, issues',
    detect: (_wt: WalkthroughResult, intg: IntegrationAnswers) => intg.gitPlatform === 'gitlab',
    // NOTE: GitLab MCP URL needs verification -- community server, may change
    template: () => ({
      type: 'http' as const,
      url: 'https://gitlab.com/-/mcp',
    }),
    testCommand: 'claude mcp list',
  },
  atlassian: {
    name: 'Atlassian',
    description: 'Jira ticket management and Confluence documentation',
    detect: (_wt: WalkthroughResult, intg: IntegrationAnswers) => intg.ticketingSystem === 'jira',
    template: () => ({
      type: 'http' as const,
      url: 'https://mcp.atlassian.com/v1/mcp',
    }),
    testCommand: 'claude mcp list',
  },
  linear: {
    name: 'Linear',
    description: 'Linear issue tracking and project management',
    detect: (_wt: WalkthroughResult, intg: IntegrationAnswers) => intg.ticketingSystem === 'linear',
    // NOTE: Linear MCP URL needs verification
    template: () => ({
      type: 'http' as const,
      url: 'https://mcp.linear.app/mcp',
    }),
    testCommand: 'claude mcp list',
  },
  sentry: {
    name: 'Sentry',
    description: 'Error monitoring and performance tracking',
    detect: () => false, // User-suggested only
    template: () => ({
      type: 'http' as const,
      url: 'https://mcp.sentry.dev/mcp',
    }),
    testCommand: 'claude mcp list',
  },
  postgres: {
    name: 'PostgreSQL',
    description: 'PostgreSQL database access via Bytebase dbhub',
    detect: (wt: WalkthroughResult, _intg: IntegrationAnswers) => hasPostgresRelatedTech(wt),
    // On Windows, command should be `cmd` with args `['/c', 'npx', '-y', '@bytebase/dbhub', ...]`
    template: () => ({
      type: 'stdio' as const,
      command: 'npx',
      args: ['-y', '@bytebase/dbhub', '--dsn', '${DATABASE_URL}'],
      env: {
        DATABASE_URL: '${DATABASE_URL}',
      },
    }),
  },
  slack: {
    name: 'Slack',
    description: 'Slack messaging and channel management',
    detect: () => false, // User-suggested only
    // NOTE: Slack MCP URL is a placeholder -- needs verification
    template: () => ({
      type: 'http' as const,
      url: 'https://mcp.slack.com/mcp',
    }),
  },
};

/**
 * Ordered list of known MCP server entry keys.
 * Relevance order: git platforms, ticketing, monitoring, database, communication.
 */
const ORDERED_KEYS: string[] = [
  'github',
  'gitlab',
  'atlassian',
  'linear',
  'sentry',
  'postgres',
  'slack',
];

/**
 * Return the curated MCP server list as an ordered array.
 */
export function getCuratedServerList(): McpServerEntry[] {
  return ORDERED_KEYS
    .filter((key) => key in MCP_SERVER_ENTRIES)
    .map((key) => MCP_SERVER_ENTRIES[key]);
}
