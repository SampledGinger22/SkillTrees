import type { ScannerRegistry } from '../scanners/registry.js';
import type { ScanContext, PipelineResult } from './context.js';
import { log } from '../shared/logger.js';

export async function runPipeline(
  registry: ScannerRegistry,
  context: ScanContext,
): Promise<ScanContext> {
  const applicable = await registry.getApplicable(context.repoRoot);

  for (const scanner of applicable) {
    try {
      log.debug(`Running scanner: ${scanner.name}`);
      const result = await scanner.scan(context.repoRoot, context);

      const pipelineResult: PipelineResult = {
        scanner: scanner.name,
        category: scanner.category,
        data: result.data,
        confidence: result.confidence,
        warnings: result.warnings,
        errors: result.errors,
      };

      context.results.push(pipelineResult);

      if (result.warnings.length > 0) {
        for (const warning of result.warnings) {
          context.warnings.push({
            scanner: scanner.name,
            message: warning,
          });
        }
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      log.warn(`Scanner "${scanner.name}" failed: ${message}`);
      context.warnings.push({
        scanner: scanner.name,
        message: `Scanner failed: ${message}`,
      });
    }
  }

  return context;
}
