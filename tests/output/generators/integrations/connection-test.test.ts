import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testMcpConnections, runConnectionTestWithRetry } from '../../../../src/output/generators/integrations/connection-test.js';
import type { McpServerConfig } from '../../../../src/output/generators/integrations/types.js';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('testMcpConnections', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns per-server pass/fail results', async () => {
    mockFetch.mockResolvedValue({ ok: true });

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const results = await testMcpConnections(servers);

    expect(results).toHaveProperty('github');
    expect(results.github).toHaveProperty('success');
    expect(typeof results.github.success).toBe('boolean');
  });

  it('marks HTTP server as success when fetch succeeds', async () => {
    mockFetch.mockResolvedValue({ ok: true });

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const results = await testMcpConnections(servers);

    expect(results.github.success).toBe(true);
  });

  it('marks HTTP server as failed when fetch throws', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const results = await testMcpConnections(servers);

    expect(results.github.success).toBe(false);
    expect(results.github.error).toBeDefined();
  });

  it('handles stdio server type', async () => {
    const servers: Record<string, McpServerConfig> = {
      postgres: {
        type: 'stdio',
        command: 'npx',
        args: ['-y', '@bytebase/dbhub'],
      },
    };

    const results = await testMcpConnections(servers);

    expect(results).toHaveProperty('postgres');
    expect(typeof results.postgres.success).toBe('boolean');
  });

  it('handles multiple servers', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true })
      .mockRejectedValueOnce(new Error('fail'));

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
      gitlab: { type: 'http', url: 'https://gitlab.com/-/mcp' },
    };

    const results = await testMcpConnections(servers);

    expect(results.github.success).toBe(true);
    expect(results.gitlab.success).toBe(false);
  });
});

describe('runConnectionTestWithRetry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns results without retry when all pass', async () => {
    mockFetch.mockResolvedValue({ ok: true });

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const askRetry = vi.fn().mockResolvedValue(false);
    const results = await runConnectionTestWithRetry(servers, askRetry);

    expect(results.github.success).toBe(true);
    expect(askRetry).not.toHaveBeenCalled();
  });

  it('calls askRetry on failure', async () => {
    mockFetch.mockRejectedValue(new Error('fail'));

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const askRetry = vi.fn().mockResolvedValue(false);
    await runConnectionTestWithRetry(servers, askRetry);

    expect(askRetry).toHaveBeenCalled();
  });

  it('respects max retry attempts (2 retries)', async () => {
    mockFetch.mockRejectedValue(new Error('fail'));

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    // Always want to retry
    const askRetry = vi.fn().mockResolvedValue(true);
    const results = await runConnectionTestWithRetry(servers, askRetry);

    // Should have been called at most 2 times (2 retry prompts)
    expect(askRetry.mock.calls.length).toBeLessThanOrEqual(2);
    expect(results.github.success).toBe(false);
  });

  it('does not abort scan flow on continued failure', async () => {
    mockFetch.mockRejectedValue(new Error('fail'));

    const servers: Record<string, McpServerConfig> = {
      github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' },
    };

    const askRetry = vi.fn().mockResolvedValue(false);

    // Should not throw, just return results
    const results = await runConnectionTestWithRetry(servers, askRetry);

    expect(results).toBeDefined();
    expect(results.github.success).toBe(false);
  });
});
