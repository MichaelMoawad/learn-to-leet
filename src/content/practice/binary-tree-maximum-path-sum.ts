// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain, with the tree value type.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'binary-tree-maximum-path-sum',
  source: { leetcode: 124, title: 'Binary Tree Maximum Path Sum' },
  title: 'Binary Tree Maximum Path Sum',
  difficulty: 'hard',
  category: 'Tree',
  pattern: 'Post-order gain',
  problem: {
    statement: [
      'A path in a binary tree is a chain of connected nodes where each node appears at most once. It may start and end at any nodes and does not have to pass through the root.',
      'Given the `root` of a binary tree, return the largest sum of node values over any non-empty path.',
      'In the examples, trees are written in level order with `null` for missing children.',
    ],
    examples: [
      { input: 'root = [3, -2, 4]', output: '7', note: 'The path 3 then 4. The -2 would only lower the sum.' },
      { input: 'root = [-8, -3, -5]', output: '-3', note: 'Every path is negative, so the best is the single node -3.' },
    ],
    constraints: ['1 <= number of nodes <= 30000', '-1000 <= Node.val <= 1000'],
  },
  challenge: {
    entry: { python: 'max_path_sum', typescript: 'maxPathSum' },
    params: [{ name: 'root', type: 'tree' }],
    returns: 'json',
    starter: {
      python: `def max_path_sum(root: Optional[TreeNode]) -> int:
    # Return the largest sum of any path in the tree.
    return 0
`,
      typescript: `function maxPathSum(root: TreeNode | null): number {
  // Return the largest sum of any path in the tree.
  return 0;
}
`,
    },
    solution: {
      python: `def max_path_sum(root: Optional[TreeNode]) -> int:
    best = -math.inf

    def gain(node: Optional[TreeNode]) -> int:
        # Best sum of a path that starts at node and goes down one side only.
        nonlocal best
        if not node:
            return 0
        left = max(gain(node.left), 0)   # drop a branch that hurts
        right = max(gain(node.right), 0)
        best = max(best, node.val + left + right)  # path bending at this node
        return node.val + max(left, right)         # a parent can extend one side only

    gain(root)
    return best
`,
      typescript: `function maxPathSum(root: TreeNode | null): number {
  let best = -Infinity;

  // Best sum of a path that starts at node and goes down one side only.
  function gain(node: TreeNode | null): number {
    if (!node) return 0;
    const left = Math.max(gain(node.left), 0); // drop a branch that hurts
    const right = Math.max(gain(node.right), 0);
    best = Math.max(best, (node.val as number) + left + right); // path bending at this node
    return (node.val as number) + Math.max(left, right); // a parent can extend one side only
  }

  gain(root);
  return best;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[3, -2, 4]], expected: 7 },
      { name: 'all negative', args: [[-8, -3, -5]], expected: -3 },
      { name: 'single node', args: [[-4]], expected: -4 },
      { name: 'best path skips the root', args: [[-6, 5, 8, null, null, 9, 3]], expected: 20 },
      { name: 'cannot fork on the way up', args: [[1, 7, -2, 4, 6]], expected: 17 },
      { name: 'negative branches are dropped', args: [[5, -3, -1]], expected: 5 },
      { name: 'right-leaning chain', args: [[1, null, 2, null, 3]], expected: 6 },
      { name: 'path through the root wins', args: [[10, 4, 5, 3, -1]], expected: 22 },
    ],
    hints: [
      'Every path has one highest node where it bends. For each node, the best path bending there is its value plus the best downward gain on each side.',
      'Write a post-order helper that returns the best downward path starting at a node. Ignore a child whose gain is negative.',
      'The helper may return only one side to its parent, because a path cannot split in two. Record the two-sided total in a separate variable.',
    ],
  },
};

export default problem;
