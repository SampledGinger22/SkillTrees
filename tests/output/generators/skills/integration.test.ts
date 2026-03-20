import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';
import { generateSelectedSkills } from '../../../../src/output/generators/skills/index.js';
import { generateBestPractices } from '../../../../src/output/generators/best-practices/index.js';

describe('integration: generateSelectedSkills', () => {
  it('generates 4 files for 2 selected skills (2 per skill)', () => {
    const wt = makeWalkthrough();
    const disc = makeDiscussion();
    const files = generateSelectedSkills(['fix-bug', 'add-feature'], wt, disc);
    expect(files).toHaveLength(4);
  });

  it('generates 16 files for all 8 skills', () => {
    const wt = makeWalkthrough();
    const disc = makeDiscussion();
    const allSkills = [
      'fix-bug',
      'add-feature',
      'add-integration',
      'create-pr',
      'review-pr',
      'document-changes',
      'spec',
      'health',
    ];
    const files = generateSelectedSkills(allSkills, wt, disc);
    expect(files).toHaveLength(16);
  });

  it('SKILL.md files contain project-specific test command', () => {
    const wt = makeWalkthrough({
      stack: {
        language: 'TypeScript',
        framework: 'Express',
        runtime: 'Node.js',
        packageManager: 'npm',
        testCommand: 'npx vitest run',
        lintCommand: 'npm run lint',
        buildCommand: 'npm run build',
        devCommand: 'npm run dev',
        allDetections: [],
        confidence: {},
      },
    });
    const files = generateSelectedSkills(['fix-bug'], wt, makeDiscussion());
    const skill = files.find((f) => f.path.endsWith('SKILL.md'));
    expect(skill).toBeDefined();
    expect(skill!.content).toContain('npx vitest run');
  });

  it('RUNBOOK.md files contain TL;DR sections', () => {
    const files = generateSelectedSkills(
      [
        'fix-bug',
        'add-feature',
        'create-pr',
        'review-pr',
        'document-changes',
        'spec',
        'health',
        'add-integration',
      ],
      makeWalkthrough(),
      makeDiscussion(),
    );
    const runbooks = files.filter((f) => f.path.endsWith('RUNBOOK.md'));
    expect(runbooks.length).toBe(8);
    for (const rb of runbooks) {
      expect(rb.content).toContain('## TL;DR');
    }
  });

  it('all generated skill files have valid YAML frontmatter', () => {
    const allSkills = [
      'fix-bug',
      'add-feature',
      'add-integration',
      'create-pr',
      'review-pr',
      'document-changes',
      'spec',
      'health',
    ];
    const files = generateSelectedSkills(allSkills, makeWalkthrough(), makeDiscussion());
    for (const file of files) {
      expect(file.content).toMatch(/^---\n/);
      expect(file.content).toContain('generated-by: skilltrees');
      expect(file.content).toContain('name: ');
      expect(file.content).toContain('gate-count: ');
    }
  });

  it('gate counts in frontmatter match actual CHECKPOINT markers for all 8 skills', () => {
    const allSkills = [
      'fix-bug',
      'add-feature',
      'add-integration',
      'create-pr',
      'review-pr',
      'document-changes',
      'spec',
      'health',
    ];
    const files = generateSelectedSkills(allSkills, makeWalkthrough(), makeDiscussion());
    const skillFiles = files.filter((f) => f.path.endsWith('SKILL.md'));
    expect(skillFiles).toHaveLength(8);

    for (const skill of skillFiles) {
      // Extract gate-count from frontmatter
      const gateMatch = skill.content.match(/gate-count: (\d+)/);
      expect(gateMatch).not.toBeNull();
      const declaredGates = parseInt(gateMatch![1], 10);

      // Count actual CHECKPOINT markers
      const checkpoints = skill.content.match(/> \*\*CHECKPOINT\*\*/g);
      const actualGates = checkpoints ? checkpoints.length : 0;

      expect(actualGates).toBe(declaredGates);
    }
  });
});

describe('integration: generateBestPractices', () => {
  it('TypeScript walkthrough generates typescript.md + node.md + index.md', () => {
    const files = generateBestPractices(makeWalkthrough(), makeDiscussion());
    const paths = files.map((f) => f.path);
    expect(paths).toContain('.claude/docs/best-practices/typescript.md');
    expect(paths).toContain('.claude/docs/best-practices/node.md');
    expect(paths).toContain('.claude/docs/best-practices/index.md');
  });

  it('all best practices files have valid YAML frontmatter', () => {
    const files = generateBestPractices(makeWalkthrough(), makeDiscussion());
    for (const file of files) {
      expect(file.content).toMatch(/^---\n/);
      expect(file.content).toContain('generated-by: skilltrees');
      expect(file.content).toContain('technology: ');
    }
  });
});
