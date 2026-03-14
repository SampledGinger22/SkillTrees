import type { WalkthroughResult } from '../../prompts/walkthrough.js';
import { buildPermissions, type TrustLevel } from '../../shared/permissions.js';
import { mergeSettingsJson } from '../merge.js';

/**
 * Generate a settings.json string for Claude Code with permission rules.
 *
 * - Calls buildPermissions() with scan results, trust level, and user overrides
 * - Wraps as { permissions: { allow, deny } }
 * - If existingSettingsJson provided, merges to preserve non-SkillTrees keys
 */
export function generateSettingsJson(
  walkthrough: WalkthroughResult,
  trustLevel: TrustLevel,
  userOverrides: { allow: string[]; remove: string[] },
  existingSettingsJson: string | null,
  mcpConfigured: boolean = false,
  hookConfig: Record<string, unknown> | null = null,
): string {
  const permissionConfig = buildPermissions(walkthrough, trustLevel, userOverrides);

  const settingsObj: Record<string, unknown> = {
    permissions: {
      allow: permissionConfig.allow,
      deny: permissionConfig.deny,
    },
  };

  if (mcpConfigured) {
    settingsObj.enableAllProjectMcpServers = true;
  }

  if (hookConfig !== null) {
    settingsObj.hooks = hookConfig;
  }

  if (existingSettingsJson !== null) {
    return mergeSettingsJson(existingSettingsJson, settingsObj);
  }

  return JSON.stringify(settingsObj, null, 2);
}
