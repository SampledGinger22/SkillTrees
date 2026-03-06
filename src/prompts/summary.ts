import * as p from '@clack/prompts';
import pc from 'picocolors';
import type { ScanContext } from '../pipeline/context.js';
import type { StackResult } from '../scanners/stack/detector.js';
import type { GitConventionResult } from '../scanners/conventions/git.js';
import type { CodeConventionResult } from '../scanners/conventions/code.js';
import type { StructureResult } from '../scanners/structure/tree.js';
import type { PatternConfirmation } from './categories/patterns.js';
import { handleCancel } from './shared.js';

export interface SummaryInput {
  stack: StackResult;
  gitConventions: GitConventionResult;
  codeConventions: CodeConventionResult;
  structure: StructureResult;
  patterns: PatternConfirmation;
}

/**
 * Show final summary of all confirmed values and ask to proceed.
 * Also includes UX-06: offer to add custom skills before final confirmation.
 */
export async function showSummary(
  input: SummaryInput,
  warnings: string[],
): Promise<{ proceed: boolean; customSkills: string[] }> {
  p.log.step('Step 6/6: Summary');

  // Show stack summary
  p.log.info(
    `${pc.bold('Stack:')} ${input.stack.language}` +
      (input.stack.framework ? ` / ${input.stack.framework}` : '') +
      ` (${input.stack.runtime})`,
  );
  if (input.stack.packageManager) {
    p.log.info(`  Package Manager: ${input.stack.packageManager}`);
  }
  if (input.stack.testCommand) {
    p.log.info(`  Test: ${input.stack.testCommand}`);
  }
  if (input.stack.buildCommand) {
    p.log.info(`  Build: ${input.stack.buildCommand}`);
  }

  // Show git conventions summary
  p.log.info(
    `${pc.bold('Git Conventions:')} ${input.gitConventions.commitFormat.pattern} / ${input.gitConventions.branchNaming.pattern}`,
  );

  // Show code conventions summary
  p.log.info(
    `${pc.bold('Code Conventions:')} ${input.codeConventions.indentation.value}, ${input.codeConventions.quotes.value} quotes, ${input.codeConventions.naming.value}`,
  );

  // Show structure summary
  p.log.info(
    `${pc.bold('Structure:')} ${input.structure.totalDirectories} dirs, ${input.structure.totalFiles} files`,
  );

  // Show patterns summary
  if (input.patterns.adoptedPatterns.length > 0) {
    p.log.info(
      `${pc.bold('Adopted Patterns:')} ${input.patterns.adoptedPatterns.map((p) => p.name).join(', ')}`,
    );
  }
  if (input.patterns.ignoredPatterns.length > 0) {
    p.log.info(
      `${pc.bold('Ignored Patterns:')} ${input.patterns.ignoredPatterns.join(', ')}`,
    );
  }

  // Show warnings
  if (warnings.length > 0) {
    p.log.warn(`${warnings.length} warning(s) during scan:`);
    for (const w of warnings) {
      p.log.warn(`  - ${w}`);
    }
  }

  // UX-06: Offer to add custom skills
  const customSkills: string[] = [];
  const wantsCustom = await p.confirm({
    message: 'Would you like to add custom skills or agents?',
  });
  handleCancel(wantsCustom);

  if (wantsCustom) {
    let addMore = true;
    while (addMore) {
      const skillName = await p.text({
        message: 'Enter skill name (e.g., "deploy", "migrate"):',
      });
      handleCancel(skillName);
      customSkills.push(String(skillName));

      const another = await p.confirm({
        message: 'Add another custom skill?',
      });
      handleCancel(another);
      addMore = Boolean(another);
    }
  }

  // Final confirmation
  const proceed = await p.confirm({
    message: 'Proceed with generation?',
  });
  handleCancel(proceed);

  return { proceed: Boolean(proceed), customSkills };
}
