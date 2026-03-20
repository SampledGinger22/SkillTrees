/**
 * Discussion phase types for gathering operational context.
 * Pure type exports -- no runtime code.
 */

import type { IntegrationAnswers } from '../../output/generators/integrations/types.js';

export type { IntegrationAnswers };

export interface WorkflowAnswers {
  codeReviewProcess: string;
  deploymentCadence: string[];
  testingCycle: string;
  bugFixProcess: string;
  featureProcess: string;
  incidentProcess: string;
}

export interface ConventionAnswers {
  approvalProcess: string;
  ticketWorkflow: string;
  namingStandards: string;
  additionalConventions: string;
}

export interface AutonomyAnswers {
  shouldDo: string[];
  shouldNotDo: string[];
  trustLevel: 'strict' | 'standard' | 'permissive';
  customBoundaries: string;
}

export interface TribalAnswers {
  undocumentedPatterns: string;
  gotchas: string;
  historicalContext: string;
}

export interface ComplianceAnswers {
  frameworks: string[];
  consequences: string[];
  customRequirements: string;
}

export interface DiscussionResult {
  workflow: WorkflowAnswers;
  conventions: ConventionAnswers;
  autonomy: AutonomyAnswers;
  tribal: TribalAnswers;
  compliance: ComplianceAnswers;
  /** Optional integration answers -- only present when integrations phase has run. */
  integrations?: IntegrationAnswers;
}

export type DiscussionCategory =
  | 'workflow'
  | 'conventions'
  | 'autonomy'
  | 'tribal'
  | 'compliance'
  | 'integrations';
