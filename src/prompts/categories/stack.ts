import * as p from '@clack/prompts';
import type { StackResult } from '../../scanners/stack/detector.js';
import type { Confidence } from '../../shared/types.js';
import { presentField } from '../shared.js';

/**
 * Confirm stack detection results with the user.
 * Each field is presented for confirmation/editing.
 */
export async function confirmStack(results: StackResult): Promise<StackResult> {
  p.log.step('Step 1/6: Stack Detection');

  const confidence = results.confidence;
  const getConf = (field: string): Confidence =>
    (confidence[field] as Confidence) ?? 'MEDIUM';

  const language = await presentField('Language', results.language, getConf('language'));
  const framework = results.framework
    ? await presentField('Framework', results.framework, getConf('framework'))
    : undefined;
  const runtime = await presentField('Runtime', results.runtime, getConf('runtime'));
  const packageManager = results.packageManager
    ? await presentField('Package Manager', results.packageManager, getConf('packageManager'))
    : undefined;
  const testCommand = results.testCommand
    ? await presentField('Test Command', results.testCommand, getConf('testCommand'))
    : undefined;
  const lintCommand = results.lintCommand
    ? await presentField('Lint Command', results.lintCommand, getConf('lintCommand'))
    : undefined;
  const buildCommand = results.buildCommand
    ? await presentField('Build Command', results.buildCommand, getConf('buildCommand'))
    : undefined;

  return {
    ...results,
    language,
    framework,
    runtime,
    packageManager,
    testCommand,
    lintCommand,
    buildCommand,
  };
}
