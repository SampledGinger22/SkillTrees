import { describe, it, expect } from 'vitest';
import { generateCreatePrSkill } from '../../../../src/output/generators/skills/create-pr.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateCreatePrSkill MCP integration', () => {
  it('includes GitHub MCP reference when gitPlatform is github', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'github',
        ticketingSystem: 'none',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: false,
      },
    });
    const files = generateCreatePrSkill(makeWalkthrough(), discussion);
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('GitHub MCP server');
    expect(skill.content).toContain('create_pull_request');
  });

  it('includes Jira MCP reference when ticketingSystem is jira', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'none',
        ticketingSystem: 'jira',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: false,
      },
    });
    const files = generateCreatePrSkill(makeWalkthrough(), discussion);
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('Jira MCP');
    expect(skill.content).toContain('update_issue');
  });

  it('output unchanged when integrations is undefined (backward compat)', () => {
    const discussion = makeDiscussion();
    const files = generateCreatePrSkill(makeWalkthrough(), discussion);
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).not.toContain('GitHub MCP');
    expect(skill.content).not.toContain('Jira MCP');
    expect(skill.content).not.toContain('PR feedback agent');
  });

  it('includes PR feedback agent note when prFeedbackEnabled is true', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'none',
        ticketingSystem: 'none',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: true,
      },
    });
    const files = generateCreatePrSkill(makeWalkthrough(), discussion);
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('PR feedback agent will automatically monitor');
  });

  it('includes both GitHub and Jira MCP when both configured', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'github',
        ticketingSystem: 'jira',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: true,
      },
    });
    const files = generateCreatePrSkill(makeWalkthrough(), discussion);
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('GitHub MCP server');
    expect(skill.content).toContain('Jira MCP');
    expect(skill.content).toContain('PR feedback agent');
  });

  it('does not include GitHub MCP when gitPlatform is gitlab', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'gitlab',
        ticketingSystem: 'none',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: false,
      },
    });
    const files = generateCreatePrSkill(makeWalkthrough(), discussion);
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).not.toContain('GitHub MCP server');
  });

  it('Jira ticket linked success criterion appears when jira configured', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'none',
        ticketingSystem: 'jira',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: false,
      },
    });
    const files = generateCreatePrSkill(makeWalkthrough(), discussion);
    const skill = files.find((f) => f.path === 'skills/st-create-pr/SKILL.md')!;
    expect(skill.content).toContain('Jira ticket linked to PR');
  });
});
