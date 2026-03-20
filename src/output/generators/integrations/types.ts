/**
 * Integration and MCP server configuration types.
 *
 * Foundation types for Phase 6: auto-detection, curated list,
 * and MCP server configuration generation.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';

export interface IntegrationAnswers {
  gitPlatform: 'github' | 'gitlab' | 'bitbucket' | 'azure-devops' | 'other' | 'none';
  gitPlatformUrl?: string;
  ticketingSystem:
    | 'jira'
    | 'linear'
    | 'shortcut'
    | 'github-issues'
    | 'gitlab-issues'
    | 'other'
    | 'none';
  ticketingUrl?: string;
  reviewTools: string[];
  additionalServers: string[];
  prFeedbackEnabled: boolean;
}

export interface McpServerConfig {
  type: 'http' | 'stdio';
  url?: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  headers?: Record<string, string>;
}

export interface McpServerEntry {
  name: string;
  description: string;
  detect: (walkthrough: WalkthroughResult, integration: IntegrationAnswers) => boolean;
  template: (integration: IntegrationAnswers) => McpServerConfig;
  testCommand?: string;
}
