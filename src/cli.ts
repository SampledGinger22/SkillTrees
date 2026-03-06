import { Command } from 'commander';
import { resolve } from 'node:path';
import { ScannerRegistry } from './scanners/registry.js';
import { createScanContext } from './pipeline/context.js';
import { runPipeline } from './pipeline/runner.js';
import { log } from './shared/logger.js';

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
    const repoRoot = resolve(options.cwd);

    log.step(`Scanning ${repoRoot}...`);

    const registry = new ScannerRegistry();

    // Scanners will be registered here as they are implemented in Plans 02-04
    // e.g. registry.register(stackScanner);

    const context = createScanContext(repoRoot, {
      dryRun: options.dryRun,
    });

    const result = await runPipeline(registry, context);

    if (result.dryRun) {
      log.info('Dry run complete. No files were written.');
    }

    if (result.warnings.length > 0) {
      log.warn(`${result.warnings.length} warning(s) during scan.`);
    }

    log.step(`Scan complete. ${result.results.length} scanner(s) produced results.`);

    // TODO: Confirmation walkthrough and output writer (Plan 05)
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
