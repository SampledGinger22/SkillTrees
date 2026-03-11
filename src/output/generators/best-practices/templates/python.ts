/**
 * Python best-practices template.
 */

import type { WalkthroughResult } from '../../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../../prompts/discussion/types.js';
import type { BestPracticesTier } from '../shared.js';

export function pythonTemplate(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): BestPracticesTier {
  const coreRules: string[] = [
    'Follow PEP 8 style guide for formatting and naming',
    'Use type hints for function signatures and class attributes',
    'Always use virtual environments for dependency isolation',
    'Prefer f-strings over .format() or % formatting',
    'Use context managers (with statements) for resource management',
    'Handle exceptions specifically -- avoid bare except clauses',
  ];

  const thisProject: string[] = [];
  const framework = walkthrough.stack.framework ?? '';
  if (framework) {
    thisProject.push(`Framework: ${framework}`);
  }
  const naming = walkthrough.codeConventions.naming.value;
  if (naming) {
    thisProject.push(`Naming convention: ${naming}`);
  }
  const testCommand = walkthrough.stack.testCommand;
  if (testCommand) {
    thisProject.push(`Test runner: ${testCommand}`);
  }

  const extendedGuidance: string[] = [
    'Use dataclasses or Pydantic models for structured data',
    'Prefer pathlib.Path over os.path for file operations',
    'Use pytest fixtures for test setup and teardown',
    'Package with pyproject.toml (PEP 621) instead of setup.py',
    'Use comprehensions judiciously -- prioritize readability over cleverness',
    'Pin dependencies with a lockfile (pip-tools, Poetry, or uv)',
  ];

  const conventions = discussion.conventions.additionalConventions ?? '';
  if (conventions.toLowerCase().includes('solid')) {
    extendedGuidance.push(
      'Apply SOLID principles: ABC for interfaces, dependency injection via constructors',
    );
  }

  return { coreRules, thisProject, extendedGuidance };
}
