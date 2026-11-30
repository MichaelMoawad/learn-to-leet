// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'subtree-of-another-tree',
  source: { leetcode: 572, title: 'Subtree of Another Tree' },
  title: 'Subtree of Another Tree',
  difficulty: 'easy',
  category: 'Tree',
  pattern: 'Same-tree check',
  problem: {
    statement: [
      'You have a large family tree `root` and a smaller tree `sub_root`. Decide whether the small one appears inside the large one.',
      'Return `true` if some node of `root` has exactly the same structure and values as `sub_root` below it, with that node and all its descendants making up the match. A match must cover the whole branch: if the node in `root` has extra descendants that `sub_root` lacks, it does not count. A tree always contains itself.',
    ],
    examples: [
      { input: 'root = [10, 6, 14, 2, 8], sub_root = [6, 2, 8]', output: 'true' },
      { input: 'root = [10, 6, 14, 2, 8, null, null, 1], sub_root = [6, 2, 8]', output: 'false', note: 'The node 2 in root has a child 1, so that branch is bigger than sub_root.' },
    ],
    constraints: ['1 <= number of nodes in root <= 2000', '1 <= number of nodes in sub_root <= 1000', '-10000 <= node.val <= 10000'],
  },
  challenge: {
    entry: { python: 'is_subtree', typescript: 'isSubtree' },
    params: [
      { name: 'root', type: 'tree' },
      { name: 'sub_root', type: 'tree' },
    ],
    returns: 'json',
    starter: {
      python: `def is_subtree(root: Optional[TreeNode], sub_root: Optional[TreeNode]) -> bool:
    # Return True if sub_root matches some whole branch of root.
    return False
`,
      typescript: `function isSubtree(root: TreeNode | null, subRoot: TreeNode | null): boolean {
  // Return true if subRoot matches some whole branch of root.
  return false;
}
`,
    },
    solution: {
      python: `def is_subtree(root: Optional[TreeNode], sub_root: Optional[TreeNode]) -> bool:
    def same(a, b):
        if a is None or b is None:
            return a is b
        return a.val == b.val and same(a.left, b.left) and same(a.right, b.right)

    if root is None:
        return sub_root is None
    # Try matching here, otherwise look in either child.
    return same(root, sub_root) or is_subtree(root.left, sub_root) or is_subtree(root.right, sub_root)
`,
      typescript: `function isSubtree(root: TreeNode | null, subRoot: TreeNode | null): boolean {
  const same = (a: TreeNode | null, b: TreeNode | null): boolean => {
    if (a === null || b === null) return a === b;
    return a.val === b.val && same(a.left, b.left) && same(a.right, b.right);
  };

  if (root === null) return subRoot === null;
  // Try matching here, otherwise look in either child.
  return same(root, subRoot) || isSubtree(root.left, subRoot) || isSubtree(root.right, subRoot);
}
`,
    },
    tests: [
      { name: 'worked example', args: [[10, 6, 14, 2, 8], [6, 2, 8]], expected: true },
      { name: 'branch has extra descendants', args: [[10, 6, 14, 2, 8, null, null, 1], [6, 2, 8]], expected: false },
      { name: 'identical trees', args: [[5], [5]], expected: true },
      { name: 'a single leaf', args: [[1, 2, 3], [3]], expected: true },
      { name: 'sub tree is larger', args: [[1], [1, 2]], expected: false },
      { name: 'same values, different shape', args: [[1, null, 2], [1, 2]], expected: false },
      { name: 'repeated values', args: [[2, 2, null, 2], [2, 2]], expected: true },
      { name: 'value absent', args: [[4, 1, 9], [7]], expected: false },
    ],
    hints: [
      'First solve a simpler question: are two given trees identical? That is a short recursion on value, left and right.',
      'Then try that check at every node of `root`. A match found at any node is enough.',
      'Compare whole branches, not just values. A node whose value matches `sub_root` may still have extra descendants.',
    ],
  },
};

export default problem;
