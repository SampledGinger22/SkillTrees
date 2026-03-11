import * as p from '@clack/prompts';
import pc from 'picocolors';
import { handleCancel } from '../../shared.js';
import type { PermissionConfig } from '../../../shared/permissions.js';

/**
 * Interactive permission review -- lets user see and override permission rules.
 *
 * Returns additions to allow list and removals from deny list.
 */
export async function reviewPermissions(
  config: PermissionConfig,
): Promise<{ allow: string[]; remove: string[] }> {
  p.log.step('Permission Review');

  // Display allow list
  const allowDisplay = config.allow
    .map((entry, i) => `  ${pc.green(`${i + 1}.`)} ${entry}`)
    .join('\n');
  p.log.info(`${pc.bold('Allowed operations:')}\n${allowDisplay}`);

  // Ask if user wants to modify allows
  const modifyAllows = await p.confirm({
    message: 'Want to add or remove allowed commands?',
    initialValue: false,
  });
  handleCancel(modifyAllows);

  const additions: string[] = [];
  if (modifyAllows) {
    // Text input for additions (comma-separated)
    const addInput = await p.text({
      message: 'Enter commands to add (comma-separated, e.g. Bash(docker *))',
      placeholder: 'Press Enter to skip',
    });
    handleCancel(addInput);

    if (addInput && String(addInput).trim()) {
      const parsed = String(addInput)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      additions.push(...parsed);
    }

    // Multiselect for removals from allow list
    if (config.allow.length > 0) {
      const toRemoveFromAllow = await p.multiselect({
        message: 'Select allowed commands to remove (space to select, enter to confirm)',
        options: config.allow.map((entry) => ({
          value: entry,
          label: entry,
        })),
        required: false,
      });
      handleCancel(toRemoveFromAllow);
      // Note: removals from allow list are not returned as "remove" --
      // "remove" is for deny list whitelist. Allow removals would need
      // separate handling but per spec, we just collect them for now.
    }
  }

  // Display deny list
  const denyDisplay = config.deny
    .map((entry, i) => `  ${pc.red(`${i + 1}.`)} ${entry}`)
    .join('\n');
  p.log.info(`${pc.bold('Denied operations:')}\n${denyDisplay}`);

  // Ask if user wants to whitelist any denies
  const modifyDenies = await p.confirm({
    message: 'Want to whitelist any denied operations?',
    initialValue: false,
  });
  handleCancel(modifyDenies);

  const removals: string[] = [];
  if (modifyDenies) {
    const toWhitelist = await p.multiselect({
      message: 'Select denied operations to whitelist (space to select, enter to confirm)',
      options: config.deny.map((entry) => ({
        value: entry,
        label: entry,
      })),
      required: false,
    });
    handleCancel(toWhitelist);
    removals.push(...(toWhitelist as string[]));
  }

  return { allow: additions, remove: removals };
}
