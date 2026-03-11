/**
 * Node.js best-practices template.
 */

import type { WalkthroughResult } from '../../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../../prompts/discussion/types.js';
import type { BestPracticesTier } from '../shared.js';

export function nodeTemplate(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): BestPracticesTier {
  const coreRules: string[] = [
    'Always handle errors in async operations -- never swallow rejections',
    'Use async/await instead of callback-based APIs',
    'Never block the event loop with synchronous I/O in production code',
    'Validate and sanitize all external input (HTTP params, env vars, file paths)',
    'Use environment variables for configuration, not hardcoded values',
    'Prefer streams for large data processing to manage memory',
  ];

  const thisProject: string[] = [];
  const runtime = walkthrough.stack.runtime ?? '';
  if (runtime) {
    thisProject.push(`Runtime: ${runtime}`);
  }
  const framework = walkthrough.stack.framework ?? '';
  if (framework) {
    thisProject.push(`Framework: ${framework}`);
  }
  const pkgManager = walkthrough.stack.packageManager;
  if (pkgManager) {
    thisProject.push(`Package manager: ${pkgManager}`);
  }

  const extendedGuidance: string[] = [
    'Use structured logging (JSON) for production observability',
    'Implement graceful shutdown handling (SIGTERM/SIGINT)',
    'Pin dependency versions or use lockfiles for reproducible builds',
    'Use connection pooling for database and HTTP clients',
    'Avoid storing large objects in memory -- prefer streaming',
    'Monitor event loop lag and memory usage in production',
  ];

  const conventions = discussion.conventions.additionalConventions ?? '';
  if (conventions.toLowerCase().includes('solid')) {
    extendedGuidance.push(
      'Apply SOLID principles: dependency injection, single-responsibility modules',
    );
  }

  return { coreRules, thisProject, extendedGuidance };
}
