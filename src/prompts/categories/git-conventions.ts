import * as p from '@clack/prompts';
import type { GitConventionResult } from '../../scanners/conventions/git.js';
import { presentField } from '../shared.js';

/**
 * Confirm git convention detection results with the user.
 */
export async function confirmGitConventions(
  results: GitConventionResult,
): Promise<GitConventionResult> {
  p.log.step('Step 2/6: Git Conventions');

  const commitPattern = await presentField(
    'Commit Format',
    `${results.commitFormat.pattern} - ${results.commitFormat.description}`,
    results.commitFormat.confidence,
  );

  const branchPattern = await presentField(
    'Branch Naming',
    `${results.branchNaming.pattern} - ${results.branchNaming.description}`,
    results.branchNaming.confidence,
  );

  return {
    ...results,
    commitFormat: {
      ...results.commitFormat,
      pattern: commitPattern.split(' - ')[0] ?? commitPattern,
      description: commitPattern.includes(' - ')
        ? commitPattern.split(' - ').slice(1).join(' - ')
        : results.commitFormat.description,
    },
    branchNaming: {
      ...results.branchNaming,
      pattern: branchPattern.split(' - ')[0] ?? branchPattern,
      description: branchPattern.includes(' - ')
        ? branchPattern.split(' - ').slice(1).join(' - ')
        : results.branchNaming.description,
    },
  };
}
