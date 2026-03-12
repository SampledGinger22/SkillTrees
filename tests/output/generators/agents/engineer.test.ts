import { describe, it, expect } from 'vitest';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';
import { generateEngineerAgent } from '../../../../src/output/generators/agents/engineer.js';

describe('generateEngineerAgent', () => {
  const walkthrough = makeWalkthrough({
    patterns: {
      adopted: [
        { name: 'Repository Pattern', description: 'Data access abstraction', adoptionRate: 0.85 },
      ],
      rejected: [],
      confirmed: [],
    },
  });
  const discussion = makeDiscussion();

  it('returns GeneratedFile[] with path .claude/agents/st-engineer.md', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('.claude/agents/st-engineer.md');
  });

  it('frontmatter has model: opus, tier: quality', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('model: opus');
    expect(content).toContain('tier: quality');
  });

  it('frontmatter tools include Write and Edit', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('tools: Read, Glob, Grep, Bash, Write, Edit');
  });

  it('body contains project-specific references (testCommand, buildCommand, lintCommand)', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('npm test');
    expect(content).toContain('npm run build');
    expect(content).toContain('npm run lint');
  });

  it('body contains domain authority section with implementation/architecture domain', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('## Authority & Boundaries');
    expect(content).toContain('Implementation approach');
    expect(content).toContain('architecture decisions');
  });

  it('body contains structural strategy lines (adopted patterns)', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('Repository Pattern');
    expect(content).toContain('85%');
  });

  it('body references CLAUDE.md as shared ground truth', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('CLAUDE.md');
  });

  it('skills field includes relevant skills', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('st-fix-bug');
    expect(content).toContain('st-add-feature');
    expect(content).toContain('st-add-integration');
    expect(content).toContain('st-spec');
  });

  it('has memory: project for cross-session learning', () => {
    const files = generateEngineerAgent(walkthrough, discussion);
    const content = files[0].content;
    expect(content).toContain('memory: project');
  });
});
