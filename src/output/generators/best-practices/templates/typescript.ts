/**
 * TypeScript best-practices template.
 */

import type { WalkthroughResult } from '../../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../../prompts/discussion/types.js';
import type { BestPracticesTier } from '../shared.js';

export function typescriptTemplate(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): BestPracticesTier {
  const coreRules: string[] = [
    'Enable strict mode in tsconfig.json',
    'Use explicit types for function parameters and return values',
    'Avoid `any` -- use `unknown` or proper generics instead',
    'Prefer `const` over `let`; never use `var`',
    'Use union types and type guards instead of type assertions',
    'Handle errors with typed catch blocks or Result types',
    'Use `readonly` for values that should not be mutated',
    'Prefer interfaces for object shapes, types for unions/intersections',
  ];

  const thisProject: string[] = [];
  const naming = walkthrough.codeConventions.naming.value;
  if (naming) {
    thisProject.push(`Uses ${naming} naming convention`);
  }
  const quotes = walkthrough.codeConventions.quotes.value;
  if (quotes) {
    thisProject.push(`Uses ${quotes} quotes`);
  }
  if (walkthrough.codeConventions.importPatterns?.barrelExports) {
    thisProject.push('Uses barrel exports (index.ts re-exports)');
  }
  const indent = walkthrough.codeConventions.indentation.value;
  if (indent) {
    thisProject.push(`Indentation: ${indent}`);
  }

  const extendedGuidance: string[] = [
    'Use generics for reusable utility types and functions',
    'Prefer async/await over raw Promises or callbacks',
    'Use discriminated unions for state machines and variant types',
    'Keep modules focused -- one primary export per file when possible',
    'Use template literal types for string pattern validation',
    'Prefer `satisfies` operator for type-safe object initialization',
  ];

  // Add structural strategy suggestions if user opted in
  const conventions = discussion.conventions.additionalConventions ?? '';
  if (conventions.toLowerCase().includes('solid')) {
    extendedGuidance.push(
      'Apply SOLID principles: single responsibility per class/module, depend on abstractions',
    );
  }
  if (conventions.toLowerCase().includes('dry')) {
    extendedGuidance.push(
      'Apply DRY: extract repeated logic into shared utilities or generics',
    );
  }

  return { coreRules, thisProject, extendedGuidance };
}
