// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'validate-binary-search-tree',
  source: { leetcode: 98, title: 'Validate Binary Search Tree' },
  title: 'Validate Binary Search Tree',
  difficulty: 'medium',
  category: 'Tree',
  pattern: 'Value bounds',
  problem: {
    statement: [
      'A library sorts its shelves with a binary tree and wants to confirm the tree is still a valid search tree.',
      'Return `true` if every node is strictly greater than everything in its left subtree and strictly smaller than everything in its right subtree. Equal values are not allowed. Checking only a node against its direct children is not enough: a deeper node can still be on the wrong side of an ancestor.',
    ],
    examples: [
      { input: 'root = [8, 4, 12, 2, 6, 10, 14]', output: 'true' },
      { input: 'root = [8, 4, 12, 2, 9]', output: 'false', note: '9 is larger than its parent 4, but it sits in the left subtree of 8.' },
    ],
    constraints: ['1 <= number of nodes <= 10000', '-2147483648 <= node.val <= 2147483647'],
  },
  challenge: {
    entry: { python: 'is_valid_bst', typescript: 'isValidBst' },
    params: [{ name: 'root', type: 'tree' }],
    returns: 'json',
    starter: {
      python: `def is_valid_bst(root: Optional[TreeNode]) -> bool:
    # Return True if the tree is a valid binary search tree.
    return False
`,
      typescript: `function isValidBst(root: TreeNode | null): boolean {
  // Return true if the tree is a valid binary search tree.
  return false;
}
`,
    },
    solution: {
      python: `def is_valid_bst(root: Optional[TreeNode]) -> bool:
    def ok(node, lo, hi):
        if node is None:
            return True
        # Every node must sit strictly between the bounds inherited from its ancestors.
        if not (lo < node.val < hi):
            return False
        return ok(node.left, lo, node.val) and ok(node.right, node.val, hi)

    return ok(root, -math.inf, math.inf)
`,
      typescript: `function isValidBst(root: TreeNode | null): boolean {
  const ok = (node: TreeNode | null, lo: number, hi: number): boolean => {
    if (node === null) return true;
    // Every node must sit strictly between the bounds inherited from its ancestors.
    if (node.val <= lo || node.val >= hi) return false;
    return ok(node.left, lo, node.val) && ok(node.right, node.val, hi);
  };

  return ok(root, -Infinity, Infinity);
}
`,
    },
    tests: [
      { name: 'worked example', args: [[8, 4, 12, 2, 6, 10, 14]], expected: true },
      { name: 'deep node on the wrong side', args: [[8, 4, 12, 2, 9]], expected: false },
      { name: 'single node', args: [[1]], expected: true },
      { name: 'equal values', args: [[2, 2, 2]], expected: false },
      { name: 'wrong side in the right subtree', args: [[5, 1, 7, null, null, 4, 8]], expected: false },
      { name: 'valid right subtree', args: [[5, 1, 7, null, null, 6, 8]], expected: true },
      { name: 'negative values', args: [[-3, -10, 0]], expected: true },
      { name: 'integer extremes', args: [[2147483647]], expected: true },
      { name: 'left chain with a bad turn', args: [[3, 2, null, null, 4]], expected: false },
    ],
    hints: [
      'Comparing each node with its parent is not enough. What does every node in a left subtree have to be smaller than?',
      'Pass a lower and an upper bound down the recursion. Going left tightens the upper bound to the current value, going right tightens the lower bound.',
      'The comparison is strict, so a duplicate fails. Start with infinite bounds so that the extreme integer values still pass.',
    ],
  },
};

export default problem;
