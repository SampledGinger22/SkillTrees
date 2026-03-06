import type { Confidence } from '../../shared/types.js';

export interface DirectoryAnnotation {
  purpose: string;
  confidence: Confidence;
}

interface AnnotationRule {
  /** Directory name patterns (exact match or with parent prefix) */
  patterns: string[];
  purpose: string;
}

const ANNOTATION_RULES: AnnotationRule[] = [
  { patterns: ['src/components', 'components'], purpose: 'UI components' },
  { patterns: ['src/api', 'api', 'routes', 'controllers'], purpose: 'API routes/endpoints' },
  { patterns: ['src/services', 'services'], purpose: 'Business logic services' },
  { patterns: ['src/models', 'models', 'entities'], purpose: 'Data models' },
  { patterns: ['src/utils', 'utils', 'helpers'], purpose: 'Utility functions' },
  { patterns: ['tests', 'test', '__tests__', 'spec'], purpose: 'Test files' },
  { patterns: ['docs', 'documentation'], purpose: 'Documentation' },
  { patterns: ['scripts', 'bin'], purpose: 'Build/utility scripts' },
  { patterns: ['config', 'configs'], purpose: 'Configuration files' },
  { patterns: ['prisma', 'drizzle'], purpose: 'Database schema (ORM)' },
  { patterns: ['migrations', 'db/migrate'], purpose: 'Database migrations' },
  { patterns: ['public', 'static', 'assets'], purpose: 'Static assets' },
  { patterns: ['.github', '.gitlab'], purpose: 'CI/CD configuration' },
  { patterns: ['hooks'], purpose: 'Git or framework hooks' },
  // Broader patterns last (lower priority)
  { patterns: ['src', 'lib', 'app'], purpose: 'Application source code' },
];

/**
 * Check if the majority of files match a certain pattern (content-based inference).
 */
function inferFromContents(contents: string[]): DirectoryAnnotation | null {
  if (contents.length === 0) return null;

  const testFilePattern = /\.(test|spec)\.(ts|tsx|js|jsx|mjs)$/;
  const testFileCount = contents.filter((f) => testFilePattern.test(f)).length;
  if (testFileCount / contents.length > 0.5) {
    return { purpose: 'Test files', confidence: 'MEDIUM' };
  }

  return null;
}

/**
 * Annotate a directory with a semantic purpose based on its name,
 * parent path, and file contents.
 */
export function annotateDirectory(
  dirName: string,
  contents: string[],
  parentPath: string,
): DirectoryAnnotation {
  // Build the full relative path for matching (e.g., "src/components")
  const fullPath = parentPath ? `${parentPath}/${dirName}` : dirName;

  // Try rule-based matching
  for (const rule of ANNOTATION_RULES) {
    for (const pattern of rule.patterns) {
      if (fullPath === pattern || dirName === pattern) {
        return { purpose: rule.purpose, confidence: 'HIGH' };
      }
    }
  }

  // Try content-based inference
  const inferred = inferFromContents(contents);
  if (inferred) return inferred;

  return { purpose: 'Unknown purpose', confidence: 'LOW' };
}
