/**
 * Generic best-practices template for unrecognized stacks.
 */

import type { WalkthroughResult } from '../../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../../prompts/discussion/types.js';
import type { BestPracticesTier } from '../shared.js';

export function genericTemplate(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): BestPracticesTier {
  const coreRules: string[] = [
    'Use version control for all source code',
    'Write tests for critical business logic',
    'Document public APIs and non-obvious design decisions',
    'Follow the principle of least surprise in naming and structure',
    'Handle errors explicitly -- never silently swallow failures',
    'Keep functions small and focused on a single task',
  ];

  const thisProject: string[] = [];
  const language = walkthrough.stack.language;
  if (language) {
    thisProject.push(`Primary language: ${language}`);
  }
  const framework = walkthrough.stack.framework;
  if (framework) {
    thisProject.push(`Framework: ${framework}`);
  }
  const testCommand = walkthrough.stack.testCommand;
  if (testCommand) {
    thisProject.push(`Test command: ${testCommand}`);
  }
  const naming = walkthrough.codeConventions.naming.value;
  if (naming) {
    thisProject.push(`Naming convention: ${naming}`);
  }

  const extendedGuidance: string[] = [
    'Prefer composition over inheritance',
    'Write self-documenting code -- use descriptive names',
    'Automate repetitive tasks (linting, formatting, testing)',
    'Review code before merging -- use pull requests',
    'Keep dependencies up to date and audit for vulnerabilities',
    'Use consistent project structure across modules',
  ];

  const conventions = discussion.conventions.additionalConventions ?? '';
  if (conventions.toLowerCase().includes('solid')) {
    extendedGuidance.push(
      'Apply SOLID principles for maintainable architecture',
    );
  }
  if (conventions.toLowerCase().includes('dry')) {
    extendedGuidance.push(
      'Apply DRY: extract shared logic into reusable modules',
    );
  }

  return { coreRules, thisProject, extendedGuidance };
}
