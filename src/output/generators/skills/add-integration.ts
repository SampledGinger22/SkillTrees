/**
 * /add-integration skill generator.
 *
 * Produces SKILL.md + RUNBOOK.md for the external service integration workflow:
 * Discover -> Contract -> Implement -> Harden -> Deliver
 * with gates after Contract, Implement, and Harden (gateCount=3 -- highest risk skill).
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  type SkillDefinition,
  type GeneratedFile,
  buildSkillFile,
  buildRunbook,
  projectReferences,
  structuralStrategyLines,
  buildStackArray,
  inferProjectType,
} from './shared.js';

export function generateAddIntegrationSkill(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const refs = projectReferences(walkthrough);
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);
  const strategyLines = structuralStrategyLines(walkthrough, discussion);

  const testLine = refs.testCommand
    ? `Run tests with \`${refs.testCommand}\` to verify integration`
    : 'Run the project test suite to verify integration';

  const def: SkillDefinition = {
    name: 'add-integration',
    description: 'Add an external service integration',
    phases: [
      {
        name: 'Discover',
        goal: 'Research the external service and identify the integration approach',
        instructions: [
          'Research the external service API or SDK documentation',
          'Identify existing integration patterns in the codebase',
          'Determine authentication requirements (API keys, OAuth, etc.)',
          'Check for existing client libraries or SDK packages',
        ],
        successCriteria: [
          'Service API/SDK documented',
          'Integration approach chosen',
          'Authentication method identified',
        ],
      },
      {
        name: 'Contract',
        goal: 'Define the interface and data contract for the integration',
        instructions: [
          'Define the TypeScript/language interface for the integration client',
          'Document expected request and response shapes',
          'List all error codes and their meanings',
          'Define configuration types (URLs, timeouts, retry counts)',
        ],
        successCriteria: [
          'Interface/types defined for the integration',
          'Request/response shapes documented',
          'Error codes catalogued',
          'Configuration shape defined',
        ],
        gateAfter: true,
      },
      {
        name: 'Implement',
        goal: 'Build the integration following project conventions',
        instructions: [
          'Implement the integration client following the defined contract',
          ...(refs.naming ? [`Follow ${refs.naming} naming conventions`] : []),
          'Add configuration for service URLs, timeouts, and credentials',
          ...strategyLines,
        ],
        successCriteria: [
          'Integration client implemented per contract',
          'Configuration externalized (not hardcoded)',
          'Code follows project conventions',
        ],
        gateAfter: true,
      },
      {
        name: 'Harden',
        goal: 'Add error handling, retry logic, and resilience patterns',
        instructions: [
          'Add comprehensive error handling for all failure scenarios',
          'Implement retry logic with exponential backoff for transient failures',
          'Add timeout handling for all external calls',
          'Consider circuit breaker patterns for cascading failure prevention',
          'Write tests with mocked external service responses',
          testLine,
          ...(refs.lintCommand ? [`Run linter with \`${refs.lintCommand}\``] : []),
        ],
        successCriteria: [
          'Error handling covers all failure scenarios',
          'Retry logic implemented with backoff',
          'Timeout handling in place',
          'Circuit breaker considerations documented',
          'Tests pass with mocked responses',
        ],
        gateAfter: true,
      },
      {
        name: 'Deliver',
        goal: 'Commit and document the integration setup',
        instructions: [
          ...(refs.commitFormat
            ? [`Commit using ${refs.commitFormat} format`]
            : ['Commit with a clear integration description']),
          'Document integration setup (environment variables, configuration)',
          'Update relevant architecture or integration docs',
        ],
        successCriteria: [
          'Integration committed with descriptive message',
          'Setup documentation written',
          'Architecture docs updated',
        ],
      },
    ],
    gateCount: 3,
    projectType,
    stack,
    requires: ['stack', 'discussion.workflow'],
    knowledgeValidation: [
      '.claude/docs/architecture/',
      '.claude/docs/conventions/',
      '.claude/maps/ — if maps are missing or stale, run `skilltrees refresh` first',
    ],
  };

  return [
    {
      path: 'skills/st-add-integration/SKILL.md',
      content: buildSkillFile(def),
      description: 'External service integration skill workflow definition',
    },
    {
      path: 'skills/st-add-integration/RUNBOOK.md',
      content: buildRunbook(def),
      description: 'External service integration skill runbook with detailed process',
    },
  ];
}
