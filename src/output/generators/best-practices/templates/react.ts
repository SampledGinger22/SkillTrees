/**
 * React best-practices template.
 */

import type { WalkthroughResult } from '../../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../../prompts/discussion/types.js';
import type { BestPracticesTier } from '../shared.js';

export function reactTemplate(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): BestPracticesTier {
  const coreRules: string[] = [
    'Use functional components with hooks (no class components)',
    'Follow the Rules of Hooks: only call at top level, only in React functions',
    'Always provide a unique `key` prop when rendering lists',
    'Keep components small and focused on a single responsibility',
    'Lift state up to the nearest common ancestor when sharing state',
    'Use controlled components for forms',
    'Memoize expensive computations with useMemo and callbacks with useCallback',
  ];

  const thisProject: string[] = [];
  const framework = walkthrough.stack.framework ?? '';
  if (framework) {
    thisProject.push(`Framework: ${framework}`);
  }
  const naming = walkthrough.codeConventions.naming.value;
  if (naming) {
    thisProject.push(`Component naming: PascalCase, variables: ${naming}`);
  }

  const extendedGuidance: string[] = [
    'Use React.lazy and Suspense for code splitting',
    'Prefer composition over prop drilling -- use Context or state management for deep state',
    'Write tests with Testing Library -- test behavior, not implementation',
    'Use semantic HTML elements for accessibility (a11y)',
    'Follow ARIA guidelines when custom widgets are necessary',
    'Avoid inline object/array creation in JSX to prevent unnecessary re-renders',
  ];

  const conventions = discussion.conventions.additionalConventions ?? '';
  if (conventions.toLowerCase().includes('atomic design')) {
    extendedGuidance.push(
      'Follow Atomic Design: atoms, molecules, organisms, templates, pages',
    );
  }

  return { coreRules, thisProject, extendedGuidance };
}
