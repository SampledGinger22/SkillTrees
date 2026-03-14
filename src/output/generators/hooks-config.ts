/**
 * Claude Code hook configuration generator.
 *
 * Generates the hooks config object for settings.json that triggers
 * the PR feedback monitoring agent on git push via PostToolUse event.
 */

/**
 * Generate the PR feedback hook configuration for settings.json.
 *
 * Returns a hooks config object matching the Claude Code hooks schema,
 * or null if PR feedback is disabled.
 *
 * Hook uses PostToolUse event with Bash matcher to detect git push commands.
 * Type is 'agent' which spawns a subagent with full tool access.
 * Timeout is 600 seconds (10 minutes) to accommodate multi-round fix cycle.
 */
export function generatePrFeedbackHook(
  prFeedbackEnabled: boolean,
): Record<string, unknown> | null {
  if (!prFeedbackEnabled) {
    return null;
  }

  return {
    PostToolUse: [
      {
        matcher: 'Bash',
        hooks: [
          {
            type: 'agent',
            prompt: `You are the PR feedback monitoring agent. Examine the tool_input.command. If it contains "git push":

1. Identify the current branch and find its associated PR
2. Wait for all reviewers to complete their review pass (poll PR status)
3. For each round (max 3):
   a. Read all unresolved review comments
   b. Implement fixes, ensuring tests still pass
   c. Commit with descriptive message: "fix(pr-feedback): address [reviewer] on [topic]"
   d. Push fixes
   e. Wait for new reviews on pushed changes
4. If issues remain after 3 rounds, comment on PR listing unresolved items

If the command does not contain "git push", exit immediately with no action.`,
            timeout: 600,
          },
        ],
        description:
          'PR feedback monitoring agent - auto-addresses review comments after push',
      },
    ],
  };
}
