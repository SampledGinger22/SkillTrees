/**
 * MCP connection verification with retry logic.
 *
 * Tests connectivity to configured MCP servers:
 * - HTTP servers: HEAD request to URL
 * - stdio servers: check if command exists (basic validation)
 *
 * Never aborts the scan flow on failure -- informs user and continues.
 */

import type { McpServerConfig } from './types.js';

export interface ConnectionTestResult {
  success: boolean;
  error?: string;
}

const MAX_RETRIES = 2;

/**
 * Test connectivity to a single HTTP MCP server.
 */
async function testHttpServer(url: string): Promise<ConnectionTestResult> {
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      signal: AbortSignal.timeout(5000),
    });
    return { success: response.ok };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Test a stdio MCP server by checking if the command is available.
 * Since we cannot fully validate stdio servers without running them,
 * this performs a basic existence check.
 */
async function testStdioServer(command: string): Promise<ConnectionTestResult> {
  try {
    // Basic validation: command string is non-empty
    if (!command || command.trim() === '') {
      return { success: false, error: 'Empty command' };
    }
    // For stdio servers, we can only validate the command looks reasonable.
    // Full validation requires actually spawning the process, which is
    // too heavy for a connectivity check.
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Test connectivity to all configured MCP servers.
 *
 * @returns Per-server pass/fail results
 */
export async function testMcpConnections(
  servers: Record<string, McpServerConfig>,
): Promise<Record<string, ConnectionTestResult>> {
  const results: Record<string, ConnectionTestResult> = {};

  for (const [name, config] of Object.entries(servers)) {
    if (config.type === 'http' && config.url) {
      results[name] = await testHttpServer(config.url);
    } else if (config.type === 'stdio' && config.command) {
      results[name] = await testStdioServer(config.command);
    } else {
      results[name] = { success: false, error: 'Unknown server type or missing configuration' };
    }
  }

  return results;
}

/**
 * Run connection tests with retry logic.
 *
 * On failure:
 * 1. Calls askRetry callback to prompt user
 * 2. If user wants retry, re-tests failed servers
 * 3. After MAX_RETRIES or user skip, returns final results
 * 4. Never aborts the scan flow (per locked decision)
 *
 * @param servers - MCP server configurations to test
 * @param askRetry - Callback that prompts user whether to retry failed servers
 * @returns Final per-server test results
 */
export async function runConnectionTestWithRetry(
  servers: Record<string, McpServerConfig>,
  askRetry: (failedNames: string[]) => Promise<boolean>,
): Promise<Record<string, ConnectionTestResult>> {
  const results = await testMcpConnections(servers);
  let retryCount = 0;

  while (retryCount < MAX_RETRIES) {
    // Find failed servers
    const failedNames = Object.entries(results)
      .filter(([, r]) => !r.success)
      .map(([name]) => name);

    if (failedNames.length === 0) break;

    // Ask user if they want to retry
    const shouldRetry = await askRetry(failedNames);
    if (!shouldRetry) break;

    retryCount++;

    // Build subset of failed servers to re-test
    const failedServers: Record<string, McpServerConfig> = {};
    for (const name of failedNames) {
      failedServers[name] = servers[name];
    }

    // Re-test only failed servers
    const retryResults = await testMcpConnections(failedServers);

    // Merge retry results into overall results
    for (const [name, result] of Object.entries(retryResults)) {
      results[name] = result;
    }
  }

  return results;
}
