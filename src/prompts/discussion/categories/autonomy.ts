import * as p from '@clack/prompts';
import { handleCancel } from '../../shared.js';
import type { AutonomyAnswers } from '../types.js';

/**
 * Ask about Claude's autonomy boundaries.
 */
export async function askAutonomy(): Promise<AutonomyAnswers> {
  p.log.step('Discussion: Autonomy Boundaries');

  const shouldDo = await p.multiselect({
    message: 'What should Claude do autonomously? (select all that apply)',
    options: [
      { value: 'run-tests', label: 'Run tests after changes' },
      { value: 'fix-lint', label: 'Auto-fix linting issues' },
      { value: 'create-branches', label: 'Create feature branches' },
      { value: 'commit-changes', label: 'Commit changes with messages' },
      { value: 'open-prs', label: 'Open pull requests' },
      { value: 'update-docs', label: 'Update documentation' },
      { value: 'install-deps', label: 'Install dependencies' },
      { value: 'run-builds', label: 'Run build commands' },
    ],
  });
  handleCancel(shouldDo);

  const shouldNotDo = await p.multiselect({
    message: 'What should Claude NOT do without asking? (select all that apply)',
    options: [
      { value: 'modify-ci', label: 'Modify CI/CD configuration' },
      { value: 'push-main', label: 'Push directly to main/master' },
      { value: 'delete-branches', label: 'Delete branches' },
      { value: 'modify-env', label: 'Modify environment files' },
      { value: 'modify-db', label: 'Modify database schema' },
      { value: 'force-push', label: 'Force push' },
      { value: 'deploy', label: 'Deploy to any environment' },
      { value: 'modify-permissions', label: 'Modify file permissions or secrets' },
    ],
  });
  handleCancel(shouldNotDo);

  const trustLevel = await p.select({
    message: 'Overall trust level for Claude',
    options: [
      { value: 'strict', label: 'Strict - Only explicitly allowed operations' },
      { value: 'standard', label: 'Standard - Common operations allowed, dangerous denied' },
      {
        value: 'permissive',
        label: 'Permissive - Most operations allowed, only truly destructive denied',
      },
    ],
  });
  handleCancel(trustLevel);

  const customBoundaries = await p.text({
    message: 'Any custom boundaries or rules for Claude? (free text)',
    placeholder: 'Press Enter to skip',
  });
  handleCancel(customBoundaries);

  return {
    shouldDo: shouldDo as string[],
    shouldNotDo: shouldNotDo as string[],
    trustLevel: trustLevel as AutonomyAnswers['trustLevel'],
    customBoundaries: String(customBoundaries),
  };
}
