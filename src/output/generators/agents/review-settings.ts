/**
 * Review settings config generator.
 *
 * Produces `.claude/review-settings.json` with configurable convergence
 * criteria, round caps, and finding categories for the adversarial
 * review workflow.
 */

import type { ReviewSettings } from '../../../shared/types.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import type { GeneratedFile } from '../skills/shared.js';

/**
 * Generate review settings config file.
 *
 * Returns a GeneratedFile targeting `.claude/review-settings.json` with
 * default ReviewSettings values. The discussion parameter is accepted
 * for future customization based on user preferences.
 */
export function generateReviewSettings(_discussion: DiscussionResult): GeneratedFile {
  const settings: ReviewSettings = {
    convergenceSeverity: 'high',
    maxInternalRounds: 3,
    maxExternalRounds: 3,
    autoRouteFindings: true,
    findingCategories: [
      'spec-flaw',
      'test-gap',
      'implementation-bug',
      'convention-violation',
    ],
  };

  return {
    path: '.claude/review-settings.json',
    content: JSON.stringify(settings, null, 2),
    description: 'Review workflow settings (convergence, round caps, routing)',
  };
}
