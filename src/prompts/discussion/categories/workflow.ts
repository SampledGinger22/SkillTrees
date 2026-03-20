import * as p from '@clack/prompts';
import { handleCancel } from '../../shared.js';
import type { WalkthroughResult } from '../../walkthrough.js';
import type { WorkflowAnswers } from '../types.js';
import type { ProjectType } from '../../../shared/types.js';

/**
 * Derive project type from walkthrough stack data.
 * Falls back to 'unknown' if not determinable.
 */
function inferProjectType(walkthrough: WalkthroughResult): ProjectType {
  if (walkthrough.stack.projectType) return walkthrough.stack.projectType;
  // Heuristic: check framework names
  const fw = walkthrough.stack.framework?.toLowerCase() ?? '';
  if (
    fw.includes('express') ||
    fw.includes('fastify') ||
    fw.includes('koa') ||
    fw.includes('django') ||
    fw.includes('flask') ||
    fw.includes('rails')
  )
    return 'api';
  if (
    fw.includes('next') ||
    fw.includes('react') ||
    fw.includes('vue') ||
    fw.includes('angular') ||
    fw.includes('svelte')
  )
    return 'ui-app';
  return 'unknown';
}

const SKIP_DEPLOYMENT_TYPES: ProjectType[] = ['cli', 'library'];

/**
 * Ask workflow and dev process questions.
 * Conditional: skip deployment cadence for CLI/library project types.
 */
export async function askWorkflow(walkthrough: WalkthroughResult): Promise<WorkflowAnswers> {
  p.log.step('Discussion: Workflow & Dev Process');

  const projectType = inferProjectType(walkthrough);

  const codeReviewProcess = await p.select({
    message: 'How does your team handle code reviews?',
    options: [
      { value: 'pr-required', label: 'PR required with approvals' },
      { value: 'pr-optional', label: 'PRs used but not mandatory' },
      { value: 'pair-review', label: 'Pair programming / live review' },
      { value: 'no-review', label: 'No formal review process' },
    ],
  });
  handleCancel(codeReviewProcess);

  let deploymentCadence: string[] = [];
  if (!SKIP_DEPLOYMENT_TYPES.includes(projectType)) {
    const deployResult = await p.multiselect({
      message: 'Deployment cadence (select all that apply)',
      options: [
        { value: 'continuous', label: 'Continuous deployment (on merge)' },
        { value: 'daily', label: 'Daily releases' },
        { value: 'weekly', label: 'Weekly releases' },
        { value: 'scheduled', label: 'Scheduled release cycles' },
        { value: 'manual', label: 'Manual / ad-hoc deployment' },
      ],
    });
    handleCancel(deployResult);
    deploymentCadence = deployResult as string[];
  }

  const testingCycle = await p.text({
    message: 'Describe your testing cycle (e.g., on-commit, pre-merge, nightly)',
    placeholder: 'Tests run on every commit and before merge',
  });
  handleCancel(testingCycle);

  const bugFixProcess = await p.text({
    message: 'Describe your bug fix workflow (triage to deploy)',
    placeholder: 'triage, reproduce, fix, test, review, deploy',
  });
  handleCancel(bugFixProcess);

  const featureProcess = await p.text({
    message: 'Describe your feature development workflow',
    placeholder: 'spec, branch, implement, test, PR, review, merge',
  });
  handleCancel(featureProcess);

  const incidentProcess = await p.text({
    message: 'Describe your incident response process',
    placeholder: 'page, assess severity, fix, deploy hotfix, postmortem',
  });
  handleCancel(incidentProcess);

  return {
    codeReviewProcess: codeReviewProcess as string,
    deploymentCadence,
    testingCycle: String(testingCycle),
    bugFixProcess: String(bugFixProcess),
    featureProcess: String(featureProcess),
    incidentProcess: String(incidentProcess),
  };
}
