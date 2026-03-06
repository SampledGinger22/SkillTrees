import { Command } from 'commander';
import { resolve } from 'node:path';
import { ScannerRegistry } from './scanners/registry.js';
import { createScanContext } from './pipeline/context.js';
import { runPipeline } from './pipeline/runner.js';
import { log } from './shared/logger.js';

// Import scanners from Plans 02-04
import { StackScanner } from './scanners/stack/detector.js';
import { DependencyScanner } from './scanners/dependencies/analyzer.js';
import { TestGapScanner } from './scanners/testing/gap-analyzer.js';
import { PresetScanner } from './scanners/presets/registry.js';
import { GitConventionScanner } from './scanners/conventions/git.js';
import { CodeConventionScanner } from './scanners/conventions/code.js';
import { PatternScanner } from './scanners/patterns/detector.js';
import { StructureScanner } from './scanners/structure/tree.js';
import { SchemaScanner } from './scanners/schema/detector.js';
import { WorkflowScanner } from './scanners/workflows/detector.js';
import { DependencyGraphScanner } from './scanners/dependencies/graph.js';
import { PurityScanner } from './scanners/purity/classifier.js';

// Import walkthrough and output
import { runWalkthrough } from './prompts/walkthrough.js';
import { writeOutputFiles } from './output/writer.js';

const program = new Command();

program
  .name('skilltrees')
  .version('1.0.0')
  .description(
    'Auto-detect stack, conventions, and structure from any repo to generate Claude Code configurations',
  );

program
  .command('scan')
  .description('Scan the current repo and generate configurations')
  .option('--cwd <path>', 'Working directory to scan', '.')
  .option('--dry-run', 'Preview what would be generated without writing files', false)
  .action(async (options: { cwd: string; dryRun: boolean }) => {
    try {
      const repoRoot = resolve(options.cwd);

      // Check for interactive terminal
      if (!process.stdout.isTTY) {
        log.error(
          'SkillTrees requires an interactive terminal. Run from a terminal with TTY support.',
        );
        process.exit(1);
      }

      log.step(`Scanning ${repoRoot}...`);

      // Register all scanners
      const registry = new ScannerRegistry();
      registry.register(new StackScanner());
      registry.register(new DependencyScanner());
      registry.register(new TestGapScanner());
      registry.register(new PresetScanner());
      registry.register(new GitConventionScanner());
      registry.register(new CodeConventionScanner());
      registry.register(new PatternScanner());
      registry.register(new StructureScanner());
      registry.register(new SchemaScanner());
      registry.register(new WorkflowScanner());
      registry.register(new DependencyGraphScanner());
      registry.register(new PurityScanner());

      const context = createScanContext(repoRoot, {
        dryRun: options.dryRun,
      });

      const result = await runPipeline(registry, context);

      if (result.warnings.length > 0) {
        log.warn(`${result.warnings.length} warning(s) during scan.`);
      }

      log.step(`Scan complete. ${result.results.length} scanner(s) produced results.`);

      // Run interactive walkthrough
      const walkthroughResult = await runWalkthrough(result);

      if (!walkthroughResult.proceed) {
        log.info('Generation cancelled.');
        return;
      }

      // Write output files (or preview in dry-run)
      const writerResult = await writeOutputFiles(
        walkthroughResult,
        repoRoot,
        options.dryRun,
      );

      if (writerResult.dryRun) {
        log.info('Dry run complete. No files were written.');
      } else {
        log.step(
          `Done! ${writerResult.filesWritten.length} file(s) generated.`,
        );
      }
    } catch (error) {
      if (error instanceof Error) {
        log.error(error.message);
      } else {
        log.error(String(error));
      }
      process.exit(1);
    }
  });

try {
  program.parse();
} catch (error) {
  if (error instanceof Error) {
    log.error(error.message);
  } else {
    log.error(String(error));
  }
  process.exit(1);
}
