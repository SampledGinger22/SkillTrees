import * as p from '@clack/prompts';
import type { CodeConventionResult } from '../../scanners/conventions/code.js';
import { presentField } from '../shared.js';

/**
 * Confirm code convention detection results with the user.
 */
export async function confirmCodeConventions(
  results: CodeConventionResult,
): Promise<CodeConventionResult> {
  p.log.step('Step 3/6: Code Conventions');

  const indentation = await presentField(
    'Indentation',
    results.indentation.value,
    results.indentation.confidence,
  );

  const quotes = await presentField(
    'Quotes',
    results.quotes.value,
    results.quotes.confidence,
  );

  const naming = await presentField(
    'Naming Style',
    results.naming.value,
    results.naming.confidence,
  );

  const importInfo = results.importPatterns.barrelExports
    ? 'barrel exports enabled'
    : 'no barrel exports';
  p.log.info(`Import Patterns: ${importInfo}`);

  return {
    ...results,
    indentation: { ...results.indentation, value: indentation },
    quotes: { ...results.quotes, value: quotes },
    naming: { ...results.naming, value: naming },
  };
}
