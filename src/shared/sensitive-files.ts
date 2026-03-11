import type { StackResult } from '../scanners/stack/detector.js';

/**
 * Universal sensitive file patterns that apply to all stacks.
 * These are gitignore-style patterns used in Read() and Edit() deny rules.
 */
export const UNIVERSAL_SENSITIVE: string[] = [
  '.env*',
  '*.pem',
  '*.key',
  '*.cert',
  'secrets/',
  'credentials/',
  '*.p12',
  '*.pfx',
  'id_rsa',
  'id_ed25519',
];

/**
 * Stack-specific sensitive file patterns, keyed by language/runtime/framework name (lowercase).
 */
export const STACK_SENSITIVE: Record<string, string[]> = {
  python: ['.pypirc', '.python-version-credentials'],
  node: ['.npmrc', '.yarnrc.yml'],
  docker: ['*.dockerconfigjson', '.docker/config.json'],
  ruby: ['.gem/credentials', '.bundle/config'],
  java: ['gradle.properties', '.m2/settings.xml'],
  go: ['.netrc'],
};

/**
 * Combine universal + stack-specific sensitive file patterns based on detected stack.
 * Deduplicates results.
 */
export function getSensitivePatterns(stack: StackResult): string[] {
  const patterns = new Set<string>(UNIVERSAL_SENSITIVE);

  // Match by runtime (lowercase)
  const runtime = stack.runtime?.toLowerCase() ?? '';
  if (runtime && STACK_SENSITIVE[runtime]) {
    for (const p of STACK_SENSITIVE[runtime]) {
      patterns.add(p);
    }
  }

  // Match by language (lowercase)
  const language = stack.language?.toLowerCase() ?? '';
  if (language && STACK_SENSITIVE[language]) {
    for (const p of STACK_SENSITIVE[language]) {
      patterns.add(p);
    }
  }

  // Match by framework (lowercase) -- e.g. "Docker"
  const framework = stack.framework?.toLowerCase() ?? '';
  if (framework && STACK_SENSITIVE[framework]) {
    for (const p of STACK_SENSITIVE[framework]) {
      patterns.add(p);
    }
  }

  return [...patterns];
}
