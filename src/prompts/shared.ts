import * as p from '@clack/prompts';
import pc from 'picocolors';
import type { Confidence } from '../shared/types.js';

/**
 * Returns a colored confidence label string.
 */
export function confidenceLabel(c: Confidence): string {
  switch (c) {
    case 'HIGH':
      return pc.green('[HIGH]');
    case 'MEDIUM':
      return pc.yellow('[MED]');
    case 'LOW':
      return pc.red('[LOW]');
  }
}

/**
 * Present a field for user confirmation.
 * LOW confidence: editable text input with best guess as default.
 * HIGH/MEDIUM: accept/edit select choice.
 */
export async function presentField(
  name: string,
  value: string,
  confidence: Confidence,
): Promise<string> {
  if (confidence === 'LOW') {
    const result = await p.text({
      message: `${name} ${confidenceLabel(confidence)}`,
      placeholder: value,
      defaultValue: value,
    });
    handleCancel(result);
    return String(result);
  }

  // HIGH or MEDIUM: accept/edit
  const choice = await p.select({
    message: `${name}: ${pc.bold(value)} ${confidenceLabel(confidence)}`,
    options: [
      { value: 'accept', label: `Accept: ${value}` },
      { value: 'edit', label: 'Edit value' },
    ],
  });
  handleCancel(choice);

  if (choice === 'edit') {
    const edited = await p.text({
      message: `Enter new value for ${name}:`,
      defaultValue: value,
    });
    handleCancel(edited);
    return String(edited);
  }

  return value;
}

/**
 * Check if a value is a cancel symbol and exit gracefully.
 */
export function handleCancel(value: unknown): void {
  if (p.isCancel(value)) {
    p.cancel('Operation cancelled.');
    process.exit(0);
  }
}
