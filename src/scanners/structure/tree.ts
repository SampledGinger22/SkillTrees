import type { Dirent } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { annotateDirectory, type DirectoryAnnotation } from './annotator.js';

export type { DirectoryAnnotation };

export interface TreeNode {
  name: string;
  path: string;
  annotation: DirectoryAnnotation;
  fileCount: number;
  primaryExtensions: string[];
  children: TreeNode[];
}

export interface StructureResult {
  tree: TreeNode;
  totalFiles: number;
  totalDirectories: number;
}

const DEFAULT_IGNORE = new Set([
  'node_modules',
  'vendor',
  'dist',
  'build',
  '.git',
  '__pycache__',
  '.venv',
  'venv',
  '.next',
  'target',
  'coverage',
  '.cache',
]);

const MAX_DEPTH = 4;

export class StructureScanner implements Scanner<StructureResult> {
  name = 'structure-mapper';
  category = 'structure' as const;

  async appliesTo(_repoRoot: string): Promise<boolean> {
    return true;
  }

  async scan(
    repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<StructureResult>> {
    let totalFiles = 0;
    let totalDirectories = 0;

    const buildTree = async (
      dirPath: string,
      depth: number,
      parentRelative: string,
    ): Promise<TreeNode[]> => {
      if (depth > MAX_DEPTH) return [];

      let entries;
      try {
        entries = await readdir(dirPath, { withFileTypes: true });
      } catch {
        return [];
      }

      const children: TreeNode[] = [];

      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (DEFAULT_IGNORE.has(entry.name)) continue;

          totalDirectories++;
          const childPath = join(dirPath, entry.name);
          const childRelative = parentRelative
            ? `${parentRelative}/${entry.name}`
            : entry.name;

          // Get direct file contents of this directory
          let dirEntries: Dirent[];
          try {
            dirEntries = await readdir(childPath, { withFileTypes: true });
          } catch {
            dirEntries = [];
          }

          const fileNames = dirEntries
            .filter((e) => e.isFile())
            .map((e) => e.name);

          const fileCount = fileNames.length;
          totalFiles += fileCount;

          // Calculate primary extensions
          const extCounts = new Map<string, number>();
          for (const fname of fileNames) {
            const ext = extname(fname);
            if (ext) {
              extCounts.set(ext, (extCounts.get(ext) ?? 0) + 1);
            }
          }
          const primaryExtensions = Array.from(extCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([ext]) => ext);

          // Determine parent path for annotation context
          const parentParts = childRelative.split('/');
          const parentForAnnotation = parentParts.slice(0, -1).join('/');

          const annotation = annotateDirectory(
            entry.name,
            fileNames,
            parentForAnnotation,
          );

          const subChildren = await buildTree(
            childPath,
            depth + 1,
            childRelative,
          );

          children.push({
            name: entry.name,
            path: childRelative,
            annotation,
            fileCount,
            primaryExtensions,
            children: subChildren,
          });
        } else if (entry.isFile() && depth === 0) {
          // Count root-level files
          totalFiles++;
        }
      }

      return children;
    };

    const rootEntries = await readdir(repoRoot, { withFileTypes: true });
    const rootFileCount = rootEntries.filter((e) => e.isFile()).length;

    const treeChildren = await buildTree(repoRoot, 1, '');

    const tree: TreeNode = {
      name: '.',
      path: '.',
      annotation: { purpose: 'Project root', confidence: 'HIGH' },
      fileCount: rootFileCount,
      primaryExtensions: [],
      children: treeChildren,
    };

    return {
      data: {
        tree,
        totalFiles,
        totalDirectories,
      },
      confidence: 'HIGH',
      warnings: [],
      errors: [],
    };
  }
}
