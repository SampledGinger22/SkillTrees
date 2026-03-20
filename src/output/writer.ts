import * as p from '@clack/prompts';
import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import type { WalkthroughResult } from '../prompts/walkthrough.js';
import type { DiscussionResult } from '../prompts/discussion/types.js';
import type { TrustLevel } from '../shared/permissions.js';
import { saveState } from '../state/store.js';
import type { PersistedState } from '../state/types.js';
import { generateCleanupTasks } from './cleanup-tasks.js';
import { generateCleanupSkill } from './cleanup-skill.js';
import { generateClaudeMd } from './generators/claude-md.js';
import { generateSettingsJson } from './generators/settings-json.js';
import { generateReferenceDocs } from './generators/reference-docs.js';
import { generateScopedRules } from './generators/scoped-rules.js';
import { generateOnboardingSummary } from './generators/onboarding.js';
import { mergeMarkedContent, MARKER_START, MARKER_END } from './merge.js';
import { generateSelectedSkills } from './generators/skills/index.js';
import { generateBestPractices } from './generators/best-practices/index.js';
import { generateAllAgents } from './generators/agents/index.js';
import { generateAllMaps } from '../maps/generator.js';
import { generateDecisionTemplate } from './generators/decision-template.js';
import { generateCommitlintTemplate } from './generators/commitlint-template.js';
import type { PipelineResult } from '../pipeline/context.js';
import { readFile } from 'node:fs/promises';
import { generateMcpJson } from './generators/mcp-json.js';
import { generatePrFeedbackHook } from './generators/hooks-config.js';
import { detectMcpServers } from './generators/integrations/detection.js';
import { generateWaveParallelismDocs } from './generators/wave-parallelism.js';
import type { McpServerConfig } from './generators/integrations/types.js';

export interface FilePreview {
  path: string;
  estimatedLines: number;
  preview?: string;
}

export interface WriterResult {
  filesWritten: string[];
  dryRun: boolean;
  wouldCreate?: FilePreview[];
  onboardingSummary?: string;
}

/**
 * Write output files based on walkthrough and discussion results.
 * In dry-run mode, no files are written; a preview is returned instead.
 *
 * Calls all Phase 2 generators: CLAUDE.md, settings.json, reference docs,
 * scoped rules, and onboarding summary. Handles merge for existing files.
 */
export async function writeOutputFiles(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
  permissionOverrides: { trustLevel: TrustLevel; allow: string[]; remove: string[] },
  repoRoot: string,
  dryRun: boolean,
  existingFiles?: {
    claudeMd?: string;
    settingsJson?: string;
    skillFiles?: Record<string, string>;
    agentFiles?: Record<string, string>;
    existingMcpJson?: string;
  },
  selectedSkills?: string[],
  pipelineResults?: PipelineResult[],
): Promise<WriterResult> {
  const hasAdoptedPatterns = walkthrough.patterns.adoptedPatterns.length > 0;

  // Build the list of files to generate
  const filesToWrite: { path: string; content: string; description: string }[] = [];

  // 1. CLAUDE.md
  const claudeMdContent = generateClaudeMd(walkthrough, discussion);
  if (existingFiles?.claudeMd) {
    filesToWrite.push({
      path: 'CLAUDE.md',
      content: mergeMarkedContent(existingFiles.claudeMd, claudeMdContent),
      description: 'Project configuration for Claude Code (merged with existing)',
    });
  } else {
    filesToWrite.push({
      path: 'CLAUDE.md',
      content: claudeMdContent,
      description: 'Project configuration for Claude Code',
    });
  }

  // 2. .claude/settings.json
  const mcpConfigured =
    discussion.integrations != null &&
    (discussion.integrations.gitPlatform !== 'none' ||
      discussion.integrations.ticketingSystem !== 'none' ||
      discussion.integrations.additionalServers.length > 0);
  const hookConfig = generatePrFeedbackHook(discussion.integrations?.prFeedbackEnabled ?? false);
  const settingsContent = generateSettingsJson(
    walkthrough,
    permissionOverrides.trustLevel,
    { allow: permissionOverrides.allow, remove: permissionOverrides.remove },
    existingFiles?.settingsJson ?? null,
    mcpConfigured,
    hookConfig,
  );
  filesToWrite.push({
    path: '.claude/settings.json',
    content: settingsContent,
    description: 'Claude Code permission rules (allow/deny)',
  });

  // 3. Reference docs (.claude/docs/)
  const referenceDocs = generateReferenceDocs(walkthrough, discussion);
  for (const doc of referenceDocs) {
    filesToWrite.push({
      path: doc.path,
      content: doc.content,
      description: `Reference documentation`,
    });
  }

  // 4. Scoped rules (.claude/rules/)
  const scopedRules = generateScopedRules(walkthrough);
  for (const rule of scopedRules) {
    filesToWrite.push({
      path: rule.path,
      content: rule.content,
      description: `Scoped rule file`,
    });
  }

  // 5. Cleanup tasks (if patterns adopted -- from Phase 1)
  if (hasAdoptedPatterns) {
    const cleanupMd = generateCleanupTasks(walkthrough.patterns.adoptedPatterns);
    filesToWrite.push({
      path: '.claude/cleanup-tasks.md',
      content: cleanupMd,
      description: 'Pattern cleanup task list',
    });
  }

  // 6. Cleanup skill (if patterns adopted -- from Phase 1)
  if (hasAdoptedPatterns) {
    const skillMd = generateCleanupSkill();
    filesToWrite.push({
      path: 'skills/st-cleanup/SKILL.md',
      content: skillMd,
      description: 'Cleanup skill definition',
    });
  }

  // 7. Onboarding summary
  const onboardingContent = generateOnboardingSummary(
    filesToWrite.map((f) => ({ path: f.path, description: f.description })),
    permissionOverrides.trustLevel,
    discussion.compliance.frameworks,
  );
  filesToWrite.push({
    path: '.claude/onboarding-summary.md',
    content: onboardingContent,
    description: 'Post-init onboarding summary',
  });

  // 8. Skill files (if selectedSkills provided)
  if (selectedSkills && selectedSkills.length > 0) {
    const skillFiles = generateSelectedSkills(selectedSkills, walkthrough, discussion);
    for (const sf of skillFiles) {
      const wrapped = `${MARKER_START}\n${sf.content}\n${MARKER_END}`;
      const existingContent = existingFiles?.skillFiles?.[sf.path];
      const finalContent = existingContent
        ? mergeMarkedContent(existingContent, sf.content)
        : wrapped;
      filesToWrite.push({
        path: sf.path,
        content: finalContent,
        description: sf.description,
      });
    }
  }

  // 9. Best practices documents
  const bpFiles = generateBestPractices(walkthrough, discussion);
  for (const bp of bpFiles) {
    const wrapped = `${MARKER_START}\n${bp.content}\n${MARKER_END}`;
    const existingContent = existingFiles?.skillFiles?.[bp.path];
    const finalContent = existingContent
      ? mergeMarkedContent(existingContent, bp.content)
      : wrapped;
    filesToWrite.push({
      path: bp.path,
      content: finalContent,
      description: bp.description,
    });
  }

  // 10. Agent files (always generated -- no selection)
  const agentFiles = generateAllAgents(walkthrough, discussion);
  for (const af of agentFiles) {
    const wrapped = `${MARKER_START}\n${af.content}\n${MARKER_END}`;
    const existingContent = existingFiles?.agentFiles?.[af.path];
    const finalContent = existingContent
      ? mergeMarkedContent(existingContent, af.content)
      : wrapped;
    filesToWrite.push({
      path: af.path,
      content: finalContent,
      description: af.description,
    });
  }

  // 11. Map files (gitignored, written to .claude/maps/)
  let mapFiles: { path: string; content: string; description: string }[] = [];
  if (pipelineResults) {
    mapFiles = generateAllMaps(
      pipelineResults,
      'skilltrees scan',
      walkthrough.patterns.adoptedPatterns.map((p) => p.name),
    );
    for (const mf of mapFiles) {
      filesToWrite.push(mf);
    }
  }

  // 12. Decision template
  const decisionTemplate = generateDecisionTemplate();
  filesToWrite.push({
    path: decisionTemplate.path,
    content: decisionTemplate.content,
    description: decisionTemplate.description,
  });

  // 13. Commitlint template (conditional on compliance frameworks)
  const commitlintFiles = generateCommitlintTemplate(discussion.compliance.frameworks);
  for (const cf of commitlintFiles) {
    filesToWrite.push({
      path: cf.path,
      content: cf.content,
      description: cf.description,
    });
  }

  // 14. Update .gitignore for .claude/maps/
  try {
    const gitignorePath = join(repoRoot, '.gitignore');
    let gitignoreContent = '';
    try {
      gitignoreContent = await readFile(gitignorePath, 'utf-8');
    } catch {
      // No existing .gitignore
    }
    if (!gitignoreContent.includes('.claude/maps/')) {
      const appendContent = '\n# SkillTrees generated maps (local only)\n.claude/maps/\n';
      filesToWrite.push({
        path: '.gitignore',
        content: gitignoreContent + appendContent,
        description: '.gitignore updated for .claude/maps/',
      });
    }
  } catch {
    // Unable to read .gitignore, skip
  }

  // 15. .mcp.json (if integrations configured)
  const mcpServersRecord: Record<string, McpServerConfig> = {};
  if (discussion.integrations && mcpConfigured) {
    const matchedEntries = detectMcpServers(walkthrough, discussion.integrations);
    for (const entry of matchedEntries) {
      mcpServersRecord[entry.name.toLowerCase()] = entry.template(discussion.integrations);
    }
    // Include user-specified additional servers as placeholder entries
    if (discussion.integrations.additionalServers) {
      for (const serverName of discussion.integrations.additionalServers) {
        const key = serverName.toLowerCase();
        if (!(key in mcpServersRecord)) {
          mcpServersRecord[key] = { type: 'http', url: `https://mcp.${key}.com/mcp` };
        }
      }
    }
    const mcpJsonContent = generateMcpJson(
      mcpServersRecord,
      existingFiles?.existingMcpJson ?? null,
    );
    filesToWrite.push({
      path: '.mcp.json',
      content: mcpJsonContent,
      description: 'MCP server configuration',
    });
  }

  // 16. Wave parallelism docs
  const waveParallelismDocs = generateWaveParallelismDocs(walkthrough, discussion);
  for (const doc of waveParallelismDocs) {
    filesToWrite.push({
      path: doc.path,
      content: doc.content,
      description: doc.description,
    });
  }

  // 17. State file (always last -- includes generated file list)
  const state: PersistedState = {
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    scanResults: {
      stack: walkthrough.stack,
      gitConventions: walkthrough.gitConventions,
      codeConventions: walkthrough.codeConventions,
      structure: {
        totalFiles: walkthrough.structure.totalFiles,
        totalDirectories: walkthrough.structure.totalDirectories,
      },
      patterns: walkthrough.patterns,
    },
    userOverrides: {},
    adoptedPatterns: walkthrough.patterns.adoptedPatterns.map((pat) => pat.name),
    discussionAnswers: discussion,
    permissionsConfig: {
      trustLevel: permissionOverrides.trustLevel,
      userOverrides: { allow: permissionOverrides.allow, remove: permissionOverrides.remove },
    },
    generatedFiles: filesToWrite.map((f) => f.path),
    generatedAgents: agentFiles.map((f) => f.path),
    selectedSkills: selectedSkills ?? [],
    ...(mapFiles.length > 0 && {
      lastMapRefresh: new Date().toISOString(),
      generatedMaps: mapFiles.map((f) => f.path),
    }),
    ...(discussion.integrations && {
      integrationAnswers: discussion.integrations,
    }),
    ...(Object.keys(mcpServersRecord).length > 0 && {
      mcpServers: mcpServersRecord,
      generatedMcpJson: true,
    }),
  };

  filesToWrite.push({
    path: '.claude/skilltrees-state.json',
    content: JSON.stringify(state, null, 2),
    description: 'SkillTrees persisted state',
  });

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
      onboardingSummary: onboardingContent,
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
    onboardingSummary: onboardingContent,
  };
}
