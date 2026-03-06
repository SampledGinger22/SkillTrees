import * as p from '@clack/prompts';
import type { StructureResult, TreeNode } from '../../scanners/structure/tree.js';
import { handleCancel } from '../shared.js';

/**
 * Confirm structure detection results with the user.
 * Shows tree overview with annotations; user can edit annotations.
 */
export async function confirmStructure(
  results: StructureResult,
): Promise<StructureResult> {
  p.log.step('Step 4/6: Project Structure');

  p.log.info(
    `Detected ${results.totalDirectories} directories, ${results.totalFiles} files`,
  );

  // Walk the tree and allow user to confirm/edit annotations
  const updatedTree = await confirmTreeNode(results.tree);

  return {
    ...results,
    tree: updatedTree,
  };
}

async function confirmTreeNode(node: TreeNode): Promise<TreeNode> {
  // Show annotation for non-root directories
  if (node.path !== '.') {
    const choice = await p.select({
      message: `${node.path}/ - ${node.annotation.purpose} [${node.annotation.confidence}]`,
      options: [
        { value: 'accept', label: `Accept: ${node.annotation.purpose}` },
        { value: 'edit', label: 'Edit annotation' },
      ],
    });
    handleCancel(choice);

    if (choice === 'edit') {
      const newPurpose = await p.text({
        message: `Enter annotation for ${node.path}/:`,
        defaultValue: node.annotation.purpose,
      });
      handleCancel(newPurpose);
      node = {
        ...node,
        annotation: { purpose: String(newPurpose), confidence: 'HIGH' },
      };
    }
  }

  // Recurse into children (only top-level directories)
  const updatedChildren: TreeNode[] = [];
  for (const child of node.children) {
    updatedChildren.push(await confirmTreeNode(child));
  }

  return { ...node, children: updatedChildren };
}
