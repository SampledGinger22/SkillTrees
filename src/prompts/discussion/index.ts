import * as p from '@clack/prompts';
import { handleCancel } from '../shared.js';
import type { WalkthroughResult } from '../walkthrough.js';
import type { PersistedState } from '../../state/types.js';
import type { DiscussionResult, DiscussionCategory } from './types.js';
import { askWorkflow } from './categories/workflow.js';
import { askConventions } from './categories/conventions.js';
import { askAutonomy } from './categories/autonomy.js';
import { askTribal } from './categories/tribal.js';
import { askCompliance } from './categories/compliance.js';
import { askIntegrations } from './categories/integrations.js';

const CATEGORY_LABELS: Record<DiscussionCategory, string> = {
  workflow: 'Workflow & Dev Process',
  conventions: 'Org Conventions',
  autonomy: 'Autonomy Boundaries',
  tribal: 'Tribal Knowledge',
  compliance: 'Compliance & Regulatory',
  integrations: 'External Integrations',
};

/**
 * Check if persisted state has discussion answers from a previous run.
 */
function getExistingAnswers(
  state: PersistedState | null,
): DiscussionResult | null {
  if (!state) return null;
  const answers = state.discussionAnswers;
  if (!answers) return null;
  // Validate that all 5 categories are present
  if (
    answers.workflow &&
    answers.conventions &&
    answers.autonomy &&
    answers.tribal &&
    answers.compliance
  ) {
    return answers;
  }
  return null;
}

/**
 * Display a formatted summary of previous discussion answers.
 */
function showPreviousSummary(answers: DiscussionResult): void {
  p.log.info(
    `Previous answers found:\n` +
      `  Workflow: ${answers.workflow.codeReviewProcess}, ${answers.workflow.deploymentCadence.length} deployment methods\n` +
      `  Conventions: ${answers.conventions.approvalProcess || '(none)'}\n` +
      `  Autonomy: trust=${answers.autonomy.trustLevel}, ${answers.autonomy.shouldDo.length} allowed, ${answers.autonomy.shouldNotDo.length} restricted\n` +
      `  Tribal: ${answers.tribal.undocumentedPatterns ? 'has patterns' : '(empty)'}\n` +
      `  Compliance: ${answers.compliance.frameworks.length > 0 ? answers.compliance.frameworks.join(', ') : '(none)'}`,
  );
}

/**
 * Run the interactive discussion phase for context gathering.
 *
 * If existingState has discussionAnswers: shows summary, asks which categories
 * to update, only re-asks selected categories, preserves the rest.
 *
 * If fresh run: calls all 5 category functions in order.
 */
export async function runDiscussion(
  walkthrough: WalkthroughResult,
  existingState: PersistedState | null,
): Promise<DiscussionResult> {
  p.intro('SkillTrees - Context Gathering');

  const existing = getExistingAnswers(existingState);

  if (existing) {
    // Re-run mode: show previous answers and ask what to update
    showPreviousSummary(existing);

    const categoriesToUpdate = await p.multiselect({
      message: 'Which categories do you want to update?',
      options: (
        Object.entries(CATEGORY_LABELS) as [DiscussionCategory, string][]
      ).map(([value, label]) => ({ value, label })),
    });
    handleCancel(categoriesToUpdate);

    const selected = new Set(categoriesToUpdate as DiscussionCategory[]);

    const workflow = selected.has('workflow')
      ? await askWorkflow(walkthrough)
      : existing.workflow;

    const conventions = selected.has('conventions')
      ? await askConventions(walkthrough)
      : existing.conventions;

    const autonomy = selected.has('autonomy')
      ? await askAutonomy()
      : existing.autonomy;

    const tribal = selected.has('tribal')
      ? await askTribal()
      : existing.tribal;

    const compliance = selected.has('compliance')
      ? await askCompliance()
      : existing.compliance;

    const integrations = selected.has('integrations')
      ? await askIntegrations(walkthrough)
      : existing.integrations;

    return { workflow, conventions, autonomy, tribal, compliance, integrations };
  }

  // Fresh run: call all 6 categories in order
  const workflow = await askWorkflow(walkthrough);
  const conventions = await askConventions(walkthrough);
  const autonomy = await askAutonomy();
  const tribal = await askTribal();
  const compliance = await askCompliance();
  const integrations = await askIntegrations(walkthrough);

  return { workflow, conventions, autonomy, tribal, compliance, integrations };
}
