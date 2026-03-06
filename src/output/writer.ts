import * as p from '@clack/prompts';
import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import type { WalkthroughResult } from '../prompts/walkthrough.js';
import { saveState } from '../state/store.js';
import type { PersistedState } from '../state/types.js';
import { generateCleanupTasks } from './cleanup-tasks.js';
import { generateCleanupSkill } from './cleanup-skill.js';

export interface FilePreview {
  path: string;
  estimatedLines: number;
  preview?: string;
}

export interface WriterResult {
  filesWritten: string[];
  dryRun: boolean;
  wouldCreate?: FilePreview[];
}

/**
 * Write output files based on walkthrough results.
 * In dry-run mode, no files are written; a preview is returned instead.
 */
export async function writeOutputFiles(
  context: WalkthroughResult,
  repoRoot: string,
  dryRun: boolean,
): Promise<WriterResult> {
  const hasAdoptedPatterns = context.patterns.adoptedPatterns.length > 0;

  // Build the list of files to generate
  const filesToWrite: { path: string; content: string }[] = [];

  // 1. State file (always)
  const state: PersistedState = {
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    scanResults: {
      stack: context.stack,
      gitConventions: context.gitConventions,
      codeConventions: context.codeConventions,
      structure: {
        totalFiles: context.structure.totalFiles,
        totalDirectories: context.structure.totalDirectories,
      },
      patterns: context.patterns,
    },
    userOverrides: {},
    adoptedPatterns: context.patterns.adoptedPatterns.map((p) => p.name),
  };

  filesToWrite.push({
    path: '.claude/skilltrees-state.json',
    content: JSON.stringify(state, null, 2),
  });

  // 2. Cleanup tasks (if patterns adopted)
  if (hasAdoptedPatterns) {
    const cleanupMd = generateCleanupTasks(context.patterns.adoptedPatterns);
    filesToWrite.push({
      path: '.claude/cleanup-tasks.md',
      content: cleanupMd,
    });
  }

  // 3. Cleanup skill (if patterns adopted)
  if (hasAdoptedPatterns) {
    const skillMd = generateCleanupSkill();
    filesToWrite.push({
      path: 'skills/st-cleanup/SKILL.md',
      content: skillMd,
    });
  }

  if (dryRun) {
    // Dry-run: show what would be generated, write nothing
    const previews: FilePreview[] = filesToWrite.map((f) => ({
      path: f.path,
      estimatedLines: f.content.split('\n').length,
      preview: f.content.substring(0, 200),
    }));

    p.log.info('Dry-run mode: No files written. Would generate:');
    for (const preview of previews) {
      p.log.info(`  ${preview.path} (~${preview.estimatedLines} lines)`);
    }

    return {
      filesWritten: [],
      dryRun: true,
      wouldCreate: previews,
    };
  }

  // Normal mode: write all files
  const filesWritten: string[] = [];

  for (const file of filesToWrite) {
    const fullPath = join(repoRoot, file.path);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, file.content, 'utf-8');
    filesWritten.push(file.path);
  }

  // Also persist state via the store module
  await saveState(repoRoot, state);

  p.log.info(`${filesWritten.length} file(s) written.`);

  return {
    filesWritten,
    dryRun: false,
  };
}
