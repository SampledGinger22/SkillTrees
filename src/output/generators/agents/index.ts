/**
 * Agent generator registry and dispatch.
 *
 * Maps all 8 agent names to their generator functions, generates GUIDE.md
 * and review-settings.json, and provides generateAllAgents for the writer
 * pipeline.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import type { AgentName } from '../../../shared/types.js';
import type { GeneratedFile } from './shared.js';
import { generateEngineerAgent } from './engineer.js';
import { generateTesterAgent } from './tester.js';
import { generateQaAgent } from './qa.js';
import { generateSecurityAgent } from './security.js';
import { generateTpmAgent } from './tpm.js';
import { generateSupportAgent } from './support.js';
import { generatePrReviewerAgent } from './pr-reviewer.js';
import { generateAdversarialAgent } from './adversarial.js';
import { generateReviewSettings } from './review-settings.js';
import { generateGuide } from './guide.js';
import { generatePrFeedbackAgent } from './pr-feedback.js';

export type AgentGenerator = (
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
) => GeneratedFile[];

/**
 * Registry mapping all 8 agent names to their generator functions.
 */
export const AGENT_GENERATORS: Record<AgentName, AgentGenerator> = {
  'engineer': generateEngineerAgent,
  'tester': generateTesterAgent,
  'qa': generateQaAgent,
  'security': generateSecurityAgent,
  'tpm': generateTpmAgent,
  'support': generateSupportAgent,
  'pr-reviewer': generatePrReviewerAgent,
  'adversarial': generateAdversarialAgent,
};

/**
 * Generate all agent files: 8 agent configs + GUIDE.md + review-settings.json.
 *
 * Called unconditionally by the writer pipeline (no selection UX -- all agents
 * are always generated).
 */
export function generateAllAgents(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const files: GeneratedFile[] = [];

  // Generate all 8 agent files
  for (const generator of Object.values(AGENT_GENERATORS)) {
    files.push(...generator(walkthrough, discussion));
  }

  // Add GUIDE.md
  files.push(generateGuide(walkthrough, discussion));

  // Add review-settings.json
  files.push(generateReviewSettings(discussion));

  // Conditionally include PR feedback agent (standalone, outside 8-agent registry)
  if (discussion.integrations?.prFeedbackEnabled) {
    files.push(...generatePrFeedbackAgent(walkthrough, discussion));
  }

  return files;
}
