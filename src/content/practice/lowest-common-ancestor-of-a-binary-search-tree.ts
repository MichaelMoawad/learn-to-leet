// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain, with the treeNodeRef value type.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'lowest-common-ancestor-of-a-binary-search-tree',
  source: { leetcode: 235, title: 'Lowest Common Ancestor of a Binary Search Tree' },
  title: 'Lowest Common Ancestor of a Binary Search Tree',
  difficulty: 'medium',
  category: 'Tree',
  pattern: 'BST descent',
  problem: {
    statement: [
      'You are given the `root` of a binary search tree with unique values, and two of its nodes, `p` and `q`.',
      'Return their lowest common ancestor: the deepest node that has both `p` and `q` in its subtree. A node counts as part of its own subtree, so `p` itself can be the answer.',
      'In the examples, `p`, `q` and the output are written as node values. Your function receives and returns the nodes themselves.',
    ],
    examples: [
      { input: 'root = [10, 5, 15, 3, 7, 12, 20], p = 3, q = 7', output: '5' },
      { input: 'root = [10, 5, 15, 3, 7, 12, 20], p = 5, q = 7', output: '5', note: 'The node holding 5 is an ancestor of itself.' },
    ],
    constraints: ['2 <= number of nodes <= 100000', 'All values are unique', 'p and q are different nodes in the tree'],
  },
  challenge: {
    entry: { python: 'lowest_common_ancestor', typescript: 'lowestCommonAncestor' },
    params: [
      { name: 'root', type: 'tree' },
      { name: 'p', type: 'treeNodeRef' },
      { name: 'q', type: 'treeNodeRef' },
    ],
    returns: 'treeNodeRef',
    starter: {
      python: `def lowest_common_ancestor(root: TreeNode, p: TreeNode, q: TreeNode) -> TreeNode:
    # Return the deepest node with both p and q below it (or equal to it).
    return root
`,
      typescript: `function lowestCommonAncestor(root: TreeNode, p: TreeNode, q: TreeNode): TreeNode | null {
  // Return the deepest node with both p and q below it (or equal to it).
  return root;
}
`,
    },
    solution: {
      python: `def lowest_common_ancestor(root: TreeNode, p: TreeNode, q: TreeNode) -> TreeNode:
    node = root
    while node:
        if p.val < node.val and q.val < node.val:
            node = node.left
        elif p.val > node.val and q.val > node.val:
            node = node.right
        else:
            return node  # p and q split here, or one of them is this node
    return None
`,
      typescript: `function lowestCommonAncestor(root: TreeNode, p: TreeNode, q: TreeNode): TreeNode | null {
  let node: TreeNode | null = root;
  while (node) {
    const v = node.val as number;
    if ((p.val as number) < v && (q.val as number) < v) node = node.left;
    else if ((p.val as number) > v && (q.val as number) > v) node = node.right;
    else return node; // p and q split here, or one of them is this node
  }
  return null;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[10, 5, 15, 3, 7, 12, 20], 3, 7], expected: 5 },
      { name: 'one node is the ancestor', args: [[10, 5, 15, 3, 7, 12, 20], 5, 7], expected: 5 },
      { name: 'split at the root', args: [[10, 5, 15, 3, 7, 12, 20], 3, 20], expected: 10 },
      { name: 'smallest tree', args: [[2, 1], 2, 1], expected: 2 },
      { name: 'p is larger than q', args: [[10, 5, 15, 3, 7, 12, 20], 20, 12], expected: 15 },
      { name: 'deep on one side', args: [[8, 4, null, 2, 6, 1, 3], 1, 3], expected: 2 },
    ],
    hints: [
      'In a search tree, everything left of a node is smaller and everything right is larger. Compare `p` and `q` with the current node.',
      'If both values are smaller, the answer is in the left subtree; if both are larger, it is in the right. Otherwise this node is where they split, and it is the answer.',
    ],
  },
};

export default problem;
