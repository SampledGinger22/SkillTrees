import { describe, it, expect } from 'vitest';
import {
  MCP_SERVER_ENTRIES,
  getCuratedServerList,
} from '../../../../src/output/generators/integrations/curated-list.js';
import type {
  IntegrationAnswers,
  McpServerConfig,
} from '../../../../src/output/generators/integrations/types.js';
import { makeWalkthrough } from '../skills/fixtures.js';

describe('getCuratedServerList', () => {
  it('returns an ordered array of McpServerEntry objects', () => {
    const list = getCuratedServerList();
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThanOrEqual(5);
  });

  it('orders git platforms first, then ticketing, then monitoring, then database, then communication', () => {
    const list = getCuratedServerList();
    const names = list.map((e) => e.name);
    const githubIdx = names.indexOf('GitHub');
    const gitlabIdx = names.indexOf('GitLab');
    const atlassianIdx = names.indexOf('Atlassian');
    const sentryIdx = names.indexOf('Sentry');
    const postgresIdx = names.indexOf('PostgreSQL');
    const slackIdx = names.indexOf('Slack');

    // Git platforms before ticketing
    expect(githubIdx).toBeLessThan(atlassianIdx);
    expect(gitlabIdx).toBeLessThan(atlassianIdx);

    // Ticketing before monitoring
    expect(atlassianIdx).toBeLessThan(sentryIdx);

    // Monitoring before database
    expect(sentryIdx).toBeLessThan(postgresIdx);

    // Database before communication
    expect(postgresIdx).toBeLessThan(slackIdx);
  });

  it('each entry has required fields: name, description, detect, template', () => {
    const list = getCuratedServerList();
    for (const entry of list) {
      expect(entry.name).toBeTruthy();
      expect(entry.description).toBeTruthy();
      expect(typeof entry.detect).toBe('function');
      expect(typeof entry.template).toBe('function');
    }
  });
});

describe('MCP_SERVER_ENTRIES', () => {
  const wt = makeWalkthrough();
  const baseIntegration: IntegrationAnswers = {
    gitPlatform: 'none',
    ticketingSystem: 'none',
    reviewTools: [],
    additionalServers: [],
    prFeedbackEnabled: false,
  };

  it('github entry detects when gitPlatform is github', () => {
    const entry = MCP_SERVER_ENTRIES['github'];
    expect(entry).toBeDefined();
    expect(entry.detect(wt, { ...baseIntegration, gitPlatform: 'github' })).toBe(true);
    expect(entry.detect(wt, baseIntegration)).toBe(false);
  });

  it('github template returns http config with correct URL', () => {
    const entry = MCP_SERVER_ENTRIES['github'];
    const config = entry.template({ ...baseIntegration, gitPlatform: 'github' });
    expect(config.type).toBe('http');
    expect(config.url).toBe('https://api.githubcopilot.com/mcp/');
  });

  it('atlassian entry detects when ticketingSystem is jira', () => {
    const entry = MCP_SERVER_ENTRIES['atlassian'];
    expect(entry).toBeDefined();
    expect(entry.detect(wt, { ...baseIntegration, ticketingSystem: 'jira' })).toBe(true);
    expect(entry.detect(wt, baseIntegration)).toBe(false);
  });

  it('atlassian template returns http config with correct URL', () => {
    const entry = MCP_SERVER_ENTRIES['atlassian'];
    const config = entry.template(baseIntegration);
    expect(config.type).toBe('http');
    expect(config.url).toBe('https://mcp.atlassian.com/v1/mcp');
  });

  it('McpServerConfig supports http type with url', () => {
    const config: McpServerConfig = { type: 'http', url: 'https://example.com/mcp' };
    expect(config.type).toBe('http');
    expect(config.url).toBeTruthy();
  });

  it('McpServerConfig supports stdio type with command and args', () => {
    const config: McpServerConfig = {
      type: 'stdio',
      command: 'npx',
      args: ['-y', '@bytebase/dbhub'],
    };
    expect(config.type).toBe('stdio');
    expect(config.command).toBeTruthy();
    expect(config.args).toBeDefined();
  });

  it('McpServerConfig supports env and headers fields', () => {
    const config: McpServerConfig = {
      type: 'http',
      url: 'https://example.com/mcp',
      env: { TOKEN: '${MY_TOKEN}' },
      headers: { Authorization: 'Bearer ${MY_TOKEN}' },
    };
    expect(config.env).toBeDefined();
    expect(config.headers).toBeDefined();
  });

  it('environment variables use ${VAR} syntax', () => {
    const entry = MCP_SERVER_ENTRIES['postgres'];
    const config = entry.template(baseIntegration);
    // postgres uses stdio with env vars in ${VAR} format
    if (config.env) {
      for (const val of Object.values(config.env)) {
        expect(val).toMatch(/\$\{[A-Z_]+\}/);
      }
    }
    if (config.args) {
      const envArgs = config.args.filter((a) => a.includes('$'));
      for (const arg of envArgs) {
        expect(arg).toMatch(/\$\{[A-Z_]+\}/);
      }
    }
  });

  it('sentry entry detect always returns false (user-suggested only)', () => {
    const entry = MCP_SERVER_ENTRIES['sentry'];
    expect(entry.detect(wt, { ...baseIntegration, gitPlatform: 'github' })).toBe(false);
  });

  it('slack entry detect always returns false (user-suggested only)', () => {
    const entry = MCP_SERVER_ENTRIES['slack'];
    expect(entry.detect(wt, baseIntegration)).toBe(false);
  });

  it('postgres entry detects when stack has postgres-related technology', () => {
    const entry = MCP_SERVER_ENTRIES['postgres'];
    // Should detect based on walkthrough stack containing postgres/prisma/typeorm indicators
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
    expect(entry.detect(pgWt, baseIntegration)).toBe(true);
  });
});
