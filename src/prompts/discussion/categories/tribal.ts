import * as p from '@clack/prompts';
import { handleCancel } from '../../shared.js';
import type { TribalAnswers } from '../types.js';

/**
 * Ask for tribal knowledge -- undocumented patterns and gotchas.
 * All fields are optional (empty string is valid).
 */
export async function askTribal(): Promise<TribalAnswers> {
  p.log.step('Discussion: Tribal Knowledge');

  const undocumentedPatterns = await p.text({
    message: 'Any undocumented patterns the team follows? (e.g., always use X for Y)',
    placeholder: 'Press Enter to skip',
  });
  handleCancel(undocumentedPatterns);

  const gotchas = await p.text({
    message: 'Known gotchas or pitfalls in the codebase?',
    placeholder: 'Press Enter to skip',
  });
  handleCancel(gotchas);

  const historicalContext = await p.text({
    message: 'Any historical context Claude should know? (e.g., past rewrites, tech debt origins)',
    placeholder: 'Press Enter to skip',
  });
  handleCancel(historicalContext);

  return {
    undocumentedPatterns: String(undocumentedPatterns),
    gotchas: String(gotchas),
    historicalContext: String(historicalContext),
  };
}
