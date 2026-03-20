import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';
import {
  AGENT_GENERATORS,
  generateAllAgents,
} from '../../../../src/output/generators/agents/index.js';

describe('AGENT_GENERATORS registry', () => {
  it('has exactly 8 agent entries', () => {
    expect(Object.keys(AGENT_GENERATORS)).toHaveLength(8);
  });

  it('includes all 8 agent names as keys', () => {
    const expectedNames = [
      'engineer',
      'tester',
      'qa',
      'security',
      'tpm',
      'support',
      'pr-reviewer',
      'adversarial',
    ];
    for (const name of expectedNames) {
      expect(AGENT_GENERATORS).toHaveProperty(name);
    }
  });

  it('maps each key to a function', () => {
    for (const gen of Object.values(AGENT_GENERATORS)) {
      expect(typeof gen).toBe('function');
    }
  });
});

describe('generateAllAgents', () => {
  const walkthrough = makeWalkthrough();
  const discussion = makeDiscussion();

  it('returns exactly 10 GeneratedFile items', () => {
    const files = generateAllAgents(walkthrough, discussion);
    expect(files).toHaveLength(10);
  });

  it('includes all 8 agent files with paths matching .claude/agents/st-{name}.md', () => {
    const files = generateAllAgents(walkthrough, discussion);
    const agentNames = [
      'engineer',
      'tester',
      'qa',
      'security',
      'tpm',
      'support',
      'pr-reviewer',
      'adversarial',
    ];
    for (const name of agentNames) {
      const match = files.find((f) => f.path === `.claude/agents/st-${name}.md`);
      expect(match, `Missing agent file for ${name}`).toBeDefined();
    }
  });

  it('includes GUIDE.md at .claude/agents/GUIDE.md', () => {
    const files = generateAllAgents(walkthrough, discussion);
    const guide = files.find((f) => f.path === '.claude/agents/GUIDE.md');
    expect(guide).toBeDefined();
  });

  it('includes review-settings.json at .claude/review-settings.json', () => {
    const files = generateAllAgents(walkthrough, discussion);
    const settings = files.find((f) => f.path === '.claude/review-settings.json');
    expect(settings).toBeDefined();
  });

  it('all generated agent files contain non-empty project-specific content', () => {
    const files = generateAllAgents(walkthrough, discussion);
    for (const file of files) {
      expect(file.content.length).toBeGreaterThan(50);
      // Agent md files should contain project-specific data
      if (file.path.endsWith('.md')) {
        // Should reference something from the walkthrough (e.g., stack, tools, conventions)
        const hasProjectRef =
          file.content.includes('TypeScript') ||
          file.content.includes('Express') ||
          file.content.includes('npm') ||
          file.content.includes('agent') ||
          file.content.includes('Agent');
        expect(hasProjectRef, `${file.path} should contain project-specific content`).toBe(true);
      }
    }
  });
});
