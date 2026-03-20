import * as p from '@clack/prompts';
import { handleCancel } from '../../shared.js';
import type { WalkthroughResult } from '../../walkthrough.js';
import type { ConventionAnswers } from '../types.js';

/**
 * Ask about org-specific conventions not captured by code scanning.
 */
export async function askConventions(_walkthrough: WalkthroughResult): Promise<ConventionAnswers> {
  p.log.step('Discussion: Org Conventions');

  const approvalProcess = await p.text({
    message: 'Describe your approval process for changes (e.g., required reviewers, sign-off)',
    placeholder: '2 approvals required, tech lead sign-off for breaking changes',
  });
  handleCancel(approvalProcess);

  const ticketWorkflow = await p.text({
    message: 'Describe your ticket/issue workflow (e.g., Jira, Linear, GitHub Issues)',
    placeholder: 'Jira ticket required in branch name and PR title',
  });
  handleCancel(ticketWorkflow);

  const namingStandards = await p.text({
    message:
      'Any naming standards NOT captured in code? (e.g., DB table naming, API endpoint naming)',
    placeholder: 'DB tables use snake_case plural, API endpoints use kebab-case',
  });
  handleCancel(namingStandards);

  const additionalConventions = await p.text({
    message: 'Any other team conventions Claude should know about?',
    placeholder: 'Press Enter to skip',
  });
  handleCancel(additionalConventions);

  return {
    approvalProcess: String(approvalProcess),
    ticketWorkflow: String(ticketWorkflow),
    namingStandards: String(namingStandards),
    additionalConventions: String(additionalConventions),
  };
}
