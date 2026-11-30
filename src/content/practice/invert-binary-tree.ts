// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain, with the tree value type.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'invert-binary-tree',
  source: { leetcode: 226, title: 'Invert Binary Tree' },
  title: 'Invert Binary Tree',
  difficulty: 'easy',
  category: 'Tree',
  pattern: 'Swap children',
  problem: {
    statement: [
      'Mirror a binary tree: at every node, the left and right children trade places, all the way down. The values stay with their nodes.',
      'Given the `root` of a binary tree, return the root of the mirrored tree. You may flip the tree in place or build a new one.',
      'In the examples, trees are written in level order with `null` for missing children.',
    ],
    examples: [
      { input: 'root = [5, 3, 8, 2, 4]', output: '[5, 8, 3, null, null, 4, 2]', note: 'The 3 subtree moves right, and its own children swap too.' },
      { input: 'root = [1, null, 2]', output: '[1, 2]' },
    ],
    constraints: ['0 <= number of nodes <= 100', '-100 <= Node.val <= 100'],
  },
  challenge: {
    entry: { python: 'invert_tree', typescript: 'invertTree' },
    params: [{ name: 'root', type: 'tree' }],
    returns: 'tree',
    starter: {
      python: `def invert_tree(root: Optional[TreeNode]) -> Optional[TreeNode]:
    # Return the root of the mirrored tree.
    return root
`,
      typescript: `function invertTree(root: TreeNode | null): TreeNode | null {
  // Return the root of the mirrored tree.
  return root;
}
`,
    },
    solution: {
      python: `def invert_tree(root: Optional[TreeNode]) -> Optional[TreeNode]:
    if not root:
        return None
    root.left, root.right = invert_tree(root.right), invert_tree(root.left)
    return root
`,
      typescript: `function invertTree(root: TreeNode | null): TreeNode | null {
  if (!root) return null;
  const left = invertTree(root.left);
  const right = invertTree(root.right);
  root.left = right;
  root.right = left;
  return root;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[5, 3, 8, 2, 4]], expected: [5, 8, 3, null, null, 4, 2] },
      { name: 'right child only', args: [[1, null, 2]], expected: [1, 2] },
      { name: 'empty tree', args: [[]], expected: [] },
      { name: 'single node', args: [[7]], expected: [7] },
      { name: 'left child only', args: [[1, 2]], expected: [1, null, 2] },
      { name: 'full tree of seven', args: [[1, 2, 3, 4, 5, 6, 7]], expected: [1, 3, 2, 7, 6, 5, 4] },
      { name: 'left-leaning chain', args: [[1, 2, null, 3]], expected: [1, null, 2, null, 3] },
      { name: 'lopsided deeper tree', args: [[10, 5, 15, null, 7, 12]], expected: [10, 15, 5, null, 12, 7] },
    ],
    hints: [
      'The mirror of a tree is its root with the two children swapped, and each of those children mirrored too.',
      'Recurse: invert both subtrees, then swap them. An empty node returns empty.',
      'If you swap first and then recurse, make sure you recurse into the swapped fields, not into a stale copy.',
    ],
  },
};

export default problem;
