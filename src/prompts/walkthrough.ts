import * as p from '@clack/prompts';
import type { ScanContext, PipelineResult } from '../pipeline/context.js';
import type { StackResult } from '../scanners/stack/detector.js';
import type { GitConventionResult } from '../scanners/conventions/git.js';
import type { CodeConventionResult } from '../scanners/conventions/code.js';
import type { StructureResult } from '../scanners/structure/tree.js';
import type { PatternResult } from '../scanners/patterns/detector.js';
import type { PartialPattern } from '../shared/types.js';
import { confirmStack } from './categories/stack.js';
import { confirmGitConventions } from './categories/git-conventions.js';
import { confirmCodeConventions } from './categories/code-conventions.js';
import { confirmStructure } from './categories/structure.js';
import { confirmPatterns, type PatternConfirmation } from './categories/patterns.js';
import { showSummary, type SummaryInput } from './summary.js';

export interface WalkthroughResult {
  stack: StackResult;
  gitConventions: GitConventionResult;
  codeConventions: CodeConventionResult;
  structure: StructureResult;
  patterns: PatternConfirmation;
  customSkills: string[];
  proceed: boolean;
}

function findResult<T>(context: ScanContext, category: string): T {
  const result = context.results.find((r) => r.category === category);
  if (!result) {
    throw new Error(`No scan result found for category: ${category}`);
  }
  return result.data as T;
}

/**
 * Run the interactive confirmation walkthrough.
 * Presents each scan category in locked order for user confirmation.
 */
export async function runWalkthrough(
  context: ScanContext,
): Promise<WalkthroughResult> {
  p.intro('SkillTrees - Project Scanner');

  // Step 1: Stack Detection
  const stackData = findResult<StackResult>(context, 'stack');
  const stack = await confirmStack(stackData);

  // Step 2: Git Conventions
  const gitData = findResult<GitConventionResult>(context, 'git-conventions');
  const gitConventions = await confirmGitConventions(gitData);

  // Step 3: Code Conventions
  const codeData = findResult<CodeConventionResult>(context, 'code-conventions');
  const codeConventions = await confirmCodeConventions(codeData);

  // Step 4: Structure
  const structureData = findResult<StructureResult>(context, 'structure');
  const structure = await confirmStructure(structureData);

  // Step 5: Patterns
  const patternData = findResult<PatternResult>(context, 'patterns');
  const patterns = await confirmPatterns(patternData.patterns);

  // Step 6: Summary
  const summaryInput: SummaryInput = {
    stack,
    gitConventions,
    codeConventions,
    structure,
    patterns,
  };

  const warnings = context.warnings.map((w) => `${w.scanner}: ${w.message}`);
  const { proceed, customSkills } = await showSummary(summaryInput, warnings);

  p.outro(proceed ? 'Generating configurations...' : 'Cancelled.');

  return {
    stack,
    gitConventions,
    codeConventions,
    structure,
    patterns,
    customSkills,
    proceed,
  };
}
