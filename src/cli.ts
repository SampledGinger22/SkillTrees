import { Command } from 'commander';
import { resolve, join } from 'node:path';
import { readFile } from 'node:fs/promises';
import * as p from '@clack/prompts';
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

// Import walkthrough, discussion, permissions, and output
import { runWalkthrough } from './prompts/walkthrough.js';
import { runDiscussion } from './prompts/discussion/index.js';
import { reviewPermissions } from './prompts/discussion/categories/permissions.js';
import { buildPermissions } from './shared/permissions.js';
import { writeOutputFiles } from './output/writer.js';
import { loadState } from './state/store.js';
import { inferProjectType } from './output/generators/skills/shared.js';
import { selectSkills } from './prompts/skill-selection.js';
import { askIntegrations } from './prompts/discussion/categories/integrations.js';
import { runConnectionTestWithRetry } from './output/generators/integrations/connection-test.js';
import { detectMcpServers } from './output/generators/integrations/detection.js';
import type { McpServerConfig } from './output/generators/integrations/types.js';
import { statusCommand } from './cli/status.js';
import { refreshCommand } from './cli/refresh.js';
import { journalCommand } from './cli/journal.js';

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

      // --- Phase 2: Re-run detection (UX-04) ---
      const existingState = await loadState(repoRoot);
      let existingFiles:
        | {
            claudeMd?: string;
            settingsJson?: string;
            skillFiles?: Record<string, string>;
            agentFiles?: Record<string, string>;
            existingMcpJson?: string;
          }
        | undefined;

      // Check for existing config files
      let existingClaudeMd: string | undefined;
      let existingSettingsJson: string | undefined;

      try {
        existingClaudeMd = await readFile(join(repoRoot, 'CLAUDE.md'), 'utf-8');
      } catch {
        // No existing CLAUDE.md
      }

      try {
        existingSettingsJson = await readFile(join(repoRoot, '.claude/settings.json'), 'utf-8');
      } catch {
        // No existing settings.json
      }

      let existingMcpJson: string | undefined;
      try {
        existingMcpJson = await readFile(join(repoRoot, '.mcp.json'), 'utf-8');
      } catch {
        // No existing .mcp.json
      }

      const hasExistingConfig = existingState || existingClaudeMd || existingSettingsJson;

      if (hasExistingConfig) {
        const rerunChoice = await p.select({
          message: 'I found existing SkillTrees configuration. How do you want to proceed?',
          options: [
            {
              value: 'merge',
              label: 'Merge -- update existing files, preserving your customizations',
            },
            {
              value: 'fresh',
              label: 'Fresh -- start clean, overwrite everything',
            },
          ],
        });

        if (p.isCancel(rerunChoice)) {
          p.cancel('Operation cancelled.');
          process.exit(0);
        }

        if (rerunChoice === 'merge') {
          const skillFileMap: Record<string, string> = {};
          if (existingState?.generatedFiles) {
            for (const fp of existingState.generatedFiles) {
              if (fp.startsWith('skills/') || fp.startsWith('.claude/docs/best-practices/')) {
                try {
                  skillFileMap[fp] = await readFile(join(repoRoot, fp), 'utf-8');
                } catch {
                  /* file may not exist yet */
                }
              }
            }
          }
          const agentFileMap: Record<string, string> = {};
          if (existingState?.generatedAgents) {
            for (const fp of existingState.generatedAgents) {
              try {
                agentFileMap[fp] = await readFile(join(repoRoot, fp), 'utf-8');
              } catch {
                /* file may not exist yet */
              }
            }
          }
          existingFiles = {
            claudeMd: existingClaudeMd,
            settingsJson: existingSettingsJson,
            skillFiles: Object.keys(skillFileMap).length > 0 ? skillFileMap : undefined,
            agentFiles: Object.keys(agentFileMap).length > 0 ? agentFileMap : undefined,
            existingMcpJson,
          };
        }
        // If 'fresh', existingFiles stays undefined (no merge)
      }

      // --- Phase 2: Run discussion ---
      const discussion = await runDiscussion(
        walkthroughResult,
        hasExistingConfig ? existingState : null,
      );

      // --- Phase 6: Integration discussion ---
      const integrations = await askIntegrations(walkthroughResult);
      discussion.integrations = integrations;

      // Connection testing for configured MCP servers
      if (
        integrations.gitPlatform !== 'none' ||
        integrations.ticketingSystem !== 'none' ||
        integrations.additionalServers.length > 0
      ) {
        const matchedEntries = detectMcpServers(walkthroughResult, integrations);
        const servers: Record<string, McpServerConfig> = {};
        for (const entry of matchedEntries) {
          servers[entry.name.toLowerCase()] = entry.template(integrations);
        }
        if (Object.keys(servers).length > 0) {
          const connectionResults = await runConnectionTestWithRetry(
            servers,
            async (failedNames) => {
              const retry = await p.confirm({
                message: `Connection test failed for: ${failedNames.join(', ')}. Retry?`,
              });
              return !p.isCancel(retry) && retry === true;
            },
          );
          const passed = Object.entries(connectionResults).filter(([, r]) => r.success).length;
          const failed = Object.entries(connectionResults).filter(([, r]) => !r.success).length;
          if (failed > 0) {
            log.warn(`MCP connection test: ${passed} passed, ${failed} failed (non-blocking).`);
          } else {
            log.step(`MCP connection test: ${passed}/${passed} servers reachable.`);
          }
        }
      }

      // --- Phase 2: Build initial permissions ---
      const initialPerms = buildPermissions(walkthroughResult, discussion.autonomy.trustLevel, {
        allow: [],
        remove: [],
      });

      // --- Phase 2: Permission review (PERM-05) ---
      const overrides = await reviewPermissions(initialPerms);

      // --- Phase 3: Skill selection ---
      const projectType = inferProjectType(walkthroughResult);
      const selectedSkills = await selectSkills(projectType);

      // --- Generate and write ---
      const writerResult = await writeOutputFiles(
        walkthroughResult,
        discussion,
        {
          trustLevel: discussion.autonomy.trustLevel,
          ...overrides,
        },
        repoRoot,
        options.dryRun,
        existingFiles,
        selectedSkills,
        result.results,
      );

      if (writerResult.dryRun) {
        log.info('Dry run complete. No files were written.');
      } else {
        log.step(`Done! ${writerResult.filesWritten.length} file(s) generated.`);
      }

      // Show onboarding summary (if not dry-run and summary available)
      if (!writerResult.dryRun && writerResult.onboardingSummary) {
        p.log.info(writerResult.onboardingSummary);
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

program
  .command('status')
  .description('Show SkillTrees project status')
  .option('--cwd <path>', 'Working directory', '.')
  .action(async (options: { cwd: string }) => {
    try {
      await statusCommand(resolve(options.cwd));
    } catch (error) {
      if (error instanceof Error) {
        log.error(error.message);
      } else {
        log.error(String(error));
      }
      process.exit(1);
    }
  });

program
  .command('refresh')
  .description('Re-run map generation from current working tree')
  .option('--cwd <path>', 'Working directory', '.')
  .action(async (options: { cwd: string }) => {
    try {
      await refreshCommand(resolve(options.cwd));
    } catch (error) {
      if (error instanceof Error) {
        log.error(error.message);
      } else {
        log.error(String(error));
      }
      process.exit(1);
    }
  });

program
  .command('journal')
  .description('Display decision log')
  .option('--cwd <path>', 'Working directory', '.')
  .action(async (options: { cwd: string }) => {
    try {
      await journalCommand(resolve(options.cwd));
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
