import { describe, it, expect } from 'vitest';
import { generateMcpJson } from '../../../src/output/generators/mcp-json.js';
import type { McpServerConfig } from '../../../src/output/generators/integrations/types.js';

describe('generateMcpJson', () => {
  it('produces correct mcpServers structure with empty existing', () => {
    const servers: Record<string, McpServerConfig> = {
      github: {
        type: 'http',
        url: 'https://api.githubcopilot.com/mcp/',
      },
    };

    const result = generateMcpJson(servers, null);
    const parsed = JSON.parse(result);

    expect(parsed).toHaveProperty('mcpServers');
    expect(parsed.mcpServers).toHaveProperty('github');
    expect(parsed.mcpServers.github.type).toBe('http');
    expect(parsed.mcpServers.github.url).toBe('https://api.githubcopilot.com/mcp/');
  });

  it('preserves existing entries on merge', () => {
    const existingJson = JSON.stringify({
      mcpServers: {
        custom: { type: 'stdio', command: 'my-tool' },
      },
    });

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const result = generateMcpJson(servers, existingJson);
    const parsed = JSON.parse(result);

    expect(parsed.mcpServers.custom).toEqual({ type: 'stdio', command: 'my-tool' });
    expect(parsed.mcpServers.github).toBeDefined();
  });

  it('does not overwrite existing server keys', () => {
    const existingJson = JSON.stringify({
      mcpServers: {
        github: { type: 'http', url: 'https://custom-github.example.com/mcp/' },
      },
    });

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const result = generateMcpJson(servers, existingJson);
    const parsed = JSON.parse(result);

    // Should keep the existing custom URL, not overwrite
    expect(parsed.mcpServers.github.url).toBe('https://custom-github.example.com/mcp/');
  });

  it('handles invalid existing JSON gracefully', () => {
    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const result = generateMcpJson(servers, 'not valid json {{{');
    const parsed = JSON.parse(result);

    expect(parsed.mcpServers.github).toBeDefined();
  });

  it('generates 2-space indented JSON', () => {
    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const result = generateMcpJson(servers, null);

    // Check for 2-space indent
    expect(result).toContain('  "mcpServers"');
  });

  it('handles multiple servers', () => {
    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
      postgres: {
        type: 'stdio',
        command: 'npx',
        args: ['-y', '@bytebase/dbhub', '--dsn', '${DATABASE_URL}'],
        env: { DATABASE_URL: '${DATABASE_URL}' },
      },
    };

    const result = generateMcpJson(servers, null);
    const parsed = JSON.parse(result);

    expect(Object.keys(parsed.mcpServers)).toHaveLength(2);
    expect(parsed.mcpServers.postgres.type).toBe('stdio');
    expect(parsed.mcpServers.postgres.command).toBe('npx');
  });

  it('handles empty servers record', () => {
    const result = generateMcpJson({}, null);
    const parsed = JSON.parse(result);

    expect(parsed).toHaveProperty('mcpServers');
    expect(Object.keys(parsed.mcpServers)).toHaveLength(0);
  });
});
