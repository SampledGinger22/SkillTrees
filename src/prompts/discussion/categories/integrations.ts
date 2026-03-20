/**
 * Integration discussion category for gathering MCP server configuration.
 *
 * Always prompts for ticketing system and additional integrations,
 * even when nothing is auto-detected. Pre-fills git platform from
 * detected remote URL.
 */

import * as p from '@clack/prompts';
import { handleCancel } from '../../shared.js';
import type { WalkthroughResult } from '../../walkthrough.js';
import type { IntegrationAnswers } from '../../../output/generators/integrations/types.js';
import { detectGitPlatform } from '../../../output/generators/integrations/detection.js';
import { getCuratedServerList } from '../../../output/generators/integrations/curated-list.js';

/**
 * Extract git remote URL from walkthrough data.
 * Tries gitConventions.remoteUrl first, falls back to undefined.
 */
function extractRemoteUrl(walkthrough: WalkthroughResult): string | undefined {
  const git = walkthrough.gitConventions as Record<string, unknown>;
  if (git && typeof git.remoteUrl === 'string') return git.remoteUrl;
  return undefined;
}

/**
 * Ask integration and MCP server configuration questions.
 *
 * Per locked decisions:
 * - Ticketing system always prompted even when none detected
 * - Additional integrations always prompted with curated list examples
 * - Git platform pre-detected from remote URL
 */
export async function askIntegrations(walkthrough: WalkthroughResult): Promise<IntegrationAnswers> {
  p.log.step('Discussion: External Integrations');

  // Pre-detect git platform
  const remoteUrl = extractRemoteUrl(walkthrough);
  const detectedPlatform = detectGitPlatform(remoteUrl);

  // 1. Git platform selection
  const gitPlatform = await p.select({
    message: 'Which git hosting platform does your team use?',
    initialValue: detectedPlatform,
    options: [
      { value: 'github', label: 'GitHub' },
      { value: 'gitlab', label: 'GitLab' },
      { value: 'bitbucket', label: 'Bitbucket' },
      { value: 'azure-devops', label: 'Azure DevOps' },
      { value: 'other', label: 'Other (self-hosted or custom)' },
      { value: 'none', label: 'None / not applicable' },
    ],
  });
  handleCancel(gitPlatform);

  // 2. Custom URL for 'other' platform
  let gitPlatformUrl: string | undefined;
  if (gitPlatform === 'other') {
    const url = await p.text({
      message: 'Enter the URL for your git platform:',
      placeholder: 'https://git.example.com',
    });
    handleCancel(url);
    gitPlatformUrl = String(url);
  }

  // 3. Ticketing system -- ALWAYS shown (per locked decision)
  const ticketingSystem = await p.select({
    message: 'What ticketing system does your team use?',
    options: [
      { value: 'jira', label: 'Jira' },
      { value: 'linear', label: 'Linear' },
      { value: 'shortcut', label: 'Shortcut' },
      { value: 'github-issues', label: 'GitHub Issues' },
      { value: 'gitlab-issues', label: 'GitLab Issues' },
      { value: 'other', label: 'Other' },
      { value: 'none', label: 'None' },
    ],
  });
  handleCancel(ticketingSystem);

  // 4. Ticketing URL for systems that need it
  let ticketingUrl: string | undefined;
  if (ticketingSystem === 'jira' || ticketingSystem === 'other') {
    const url = await p.text({
      message: 'Enter the URL for your ticketing system:',
      placeholder:
        ticketingSystem === 'jira'
          ? 'https://mycompany.atlassian.net'
          : 'https://tickets.example.com',
    });
    handleCancel(url);
    ticketingUrl = String(url);
  }

  // 5. Review tools multi-select
  const reviewTools = await p.multiselect({
    message: 'Which code review tools does your team use? (select all that apply)',
    options: [
      { value: 'coderabbit', label: 'CodeRabbit' },
      { value: 'codacy', label: 'Codacy' },
      { value: 'sonarqube', label: 'SonarQube' },
      { value: 'reviewdog', label: 'Reviewdog' },
      { value: 'none', label: 'None' },
    ],
    required: false,
  });
  handleCancel(reviewTools);

  // 6. Additional MCP servers -- ALWAYS shown (per locked decision)
  const curatedList = getCuratedServerList();
  const additionalOptions = curatedList.map((entry) => ({
    value: entry.name.toLowerCase(),
    label: `${entry.name} - ${entry.description}`,
  }));

  const additionalServers = await p.multiselect({
    message: 'Would you like to connect any additional external tools?',
    options: [...additionalOptions, { value: 'none', label: 'None' }],
    required: false,
  });
  handleCancel(additionalServers);

  // 7. PR feedback agent opt-in
  const prFeedbackEnabled = await p.confirm({
    message: 'Enable automatic PR feedback monitoring? (auto-addresses review comments after push)',
  });
  handleCancel(prFeedbackEnabled);

  // Filter out 'none' sentinel from arrays
  const filteredReviewTools = (reviewTools as string[]).filter((t) => t !== 'none');
  const filteredAdditionalServers = (additionalServers as string[]).filter((s) => s !== 'none');

  return {
    gitPlatform: gitPlatform as IntegrationAnswers['gitPlatform'],
    gitPlatformUrl,
    ticketingSystem: ticketingSystem as IntegrationAnswers['ticketingSystem'],
    ticketingUrl,
    reviewTools: filteredReviewTools,
    additionalServers: filteredAdditionalServers,
    prFeedbackEnabled: prFeedbackEnabled as boolean,
  };
}
