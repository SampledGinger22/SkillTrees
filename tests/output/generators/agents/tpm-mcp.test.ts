import { describe, it, expect } from 'vitest';
import { generateTpmAgent } from '../../../../src/output/generators/agents/tpm.js';
import { makeWalkthrough, makeDiscussion } from './fixtures.js';

describe('generateTpmAgent MCP integration', () => {
  it('includes Jira MCP section when ticketingSystem is jira', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'none',
        ticketingSystem: 'jira',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: false,
      },
    });
    const files = generateTpmAgent(makeWalkthrough(), discussion);
    const content = files[0].content;
    expect(content).toContain('## Jira Integration');
    expect(content).toContain('get_issue');
    expect(content).toContain('transition_issue');
    expect(content).toContain('add_comment');
  });

  it('output unchanged when integrations is undefined', () => {
    const discussion = makeDiscussion();
    const files = generateTpmAgent(makeWalkthrough(), discussion);
    const content = files[0].content;
    expect(content).not.toContain('## Jira Integration');
    expect(content).not.toContain('## Linear Integration');
  });

  it('includes Linear MCP section when ticketingSystem is linear', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'none',
        ticketingSystem: 'linear',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: false,
      },
    });
    const files = generateTpmAgent(makeWalkthrough(), discussion);
    const content = files[0].content;
    expect(content).toContain('## Linear Integration');
    expect(content).toContain('get_issue');
    expect(content).toContain('create_comment');
  });

  it('does not include Jira section when ticketingSystem is linear', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'none',
        ticketingSystem: 'linear',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: false,
      },
    });
    const files = generateTpmAgent(makeWalkthrough(), discussion);
    const content = files[0].content;
    expect(content).not.toContain('## Jira Integration');
  });

  it('does not include integration section when ticketingSystem is none', () => {
    const discussion = makeDiscussion({
      integrations: {
        gitPlatform: 'github',
        ticketingSystem: 'none',
        reviewTools: [],
        additionalServers: [],
        prFeedbackEnabled: false,
      },
    });
    const files = generateTpmAgent(makeWalkthrough(), discussion);
    const content = files[0].content;
    expect(content).not.toContain('## Jira Integration');
    expect(content).not.toContain('## Linear Integration');
  });
});
