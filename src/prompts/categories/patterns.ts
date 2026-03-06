import * as p from '@clack/prompts';
import pc from 'picocolors';
import type { PartialPatternResult } from '../../scanners/patterns/partial.js';
import type { PartialPattern } from '../../shared/types.js';
import { handleCancel } from '../shared.js';

export interface PatternConfirmation {
  adoptedPatterns: PartialPattern[];
  ignoredPatterns: string[];
}

/**
 * Confirm patterns with the user. This is step 5 -- the dedicated partial pattern step.
 * - Adopted (>70%): shown for confirmation (not silently accepted)
 * - Partial (40-70%): shown with adopt/ignore choice
 * - Noise (<40%): not shown
 */
export async function confirmPatterns(
  patterns: PartialPatternResult[],
): Promise<PatternConfirmation> {
  p.log.step('Step 5/6: Patterns & Conventions');

  const adoptedPatterns: PartialPattern[] = [];
  const ignoredPatterns: string[] = [];

  // Filter to only adopted and partial patterns (skip noise)
  const relevantPatterns = patterns.filter(
    (pat) => pat.status === 'adopted' || pat.status === 'partial',
  );

  if (relevantPatterns.length === 0) {
    p.log.info('No significant patterns detected.');
    return { adoptedPatterns, ignoredPatterns };
  }

  for (const pattern of relevantPatterns) {
    if (pattern.status === 'adopted') {
      // Auto-adopted (>70%) -- show for confirmation, not silently accepted
      p.log.info(
        `${pc.green('Adopted')}: ${pattern.name} (${pattern.adoptionRate}% adoption) - ${pattern.description}`,
      );

      const choice = await p.select({
        message: `${pattern.name}: Widely adopted. Keep as standard?`,
        options: [
          { value: 'adopt', label: 'Keep as standard' },
          { value: 'ignore', label: 'Ignore this pattern' },
        ],
      });
      handleCancel(choice);

      if (choice === 'adopt') {
        adoptedPatterns.push({
          name: pattern.name,
          description: pattern.description,
          adoptionRate: pattern.adoptionRate,
          adherentFiles: pattern.adherentFiles,
          nonAdherentFiles: pattern.nonAdherentFiles,
        });
      } else {
        ignoredPatterns.push(pattern.name);
      }
    } else if (pattern.status === 'partial') {
      // Partial (40-70%) -- ask adopt or ignore
      p.log.info(
        `${pc.yellow('Partial')}: ${pattern.name} (${pattern.adoptionRate}% adoption) - ${pattern.description}`,
      );

      const choice = await p.select({
        message: `${pattern.name} (${pattern.adoptionRate}%): Adopt as standard or ignore?`,
        options: [
          { value: 'adopt', label: 'Adopt as standard (generates cleanup tasks)' },
          { value: 'ignore', label: 'Ignore this pattern' },
        ],
      });
      handleCancel(choice);

      if (choice === 'adopt') {
        adoptedPatterns.push({
          name: pattern.name,
          description: pattern.description,
          adoptionRate: pattern.adoptionRate,
          adherentFiles: pattern.adherentFiles,
          nonAdherentFiles: pattern.nonAdherentFiles,
        });
      } else {
        ignoredPatterns.push(pattern.name);
      }
    }
  }

  p.log.info(
    `${adoptedPatterns.length} pattern(s) adopted, ${ignoredPatterns.length} ignored.`,
  );

  return { adoptedPatterns, ignoredPatterns };
}
