/**
 * .mcp.json file generator with merge support.
 *
 * CRITICAL: MCP servers go in .mcp.json, NOT in settings.json.
 * Existing entries are preserved on re-run (no clobbering).
 * New entries only added if key not already present.
 */

import type { McpServerConfig } from './integrations/types.js';

/**
 * Generate .mcp.json content with merge support.
 *
 * @param servers - New MCP server configurations to add
 * @param existingMcpJson - Existing .mcp.json content (null if none)
 * @returns Formatted JSON string with 2-space indent
 *
 * Merge behavior:
 * - Parse existing if provided (invalid JSON treated as empty)
 * - For each server in `servers`, only add if key not present in existing.mcpServers
 * - Existing entries are never modified or removed
 */
export function generateMcpJson(
  servers: Record<string, McpServerConfig>,
  existingMcpJson: string | null,
): string {
  let existing: Record<string, unknown> = {};

  if (existingMcpJson) {
    try {
      existing = JSON.parse(existingMcpJson) as Record<string, unknown>;
    } catch {
      // Invalid JSON -- start fresh
      existing = {};
    }
  }

  // Ensure mcpServers key exists
  const existingServers = (existing.mcpServers ?? {}) as Record<string, unknown>;

  // Merge: only add new keys, never overwrite existing
  for (const [name, config] of Object.entries(servers)) {
    if (!(name in existingServers)) {
      existingServers[name] = config;
    }
  }

  existing.mcpServers = existingServers;

  return JSON.stringify(existing, null, 2);
}
