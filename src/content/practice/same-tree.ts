// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain, with the tree value type.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'same-tree',
  source: { leetcode: 100, title: 'Same Tree' },
  title: 'Same Tree',
  difficulty: 'easy',
  category: 'Tree',
  pattern: 'Parallel recursion',
  problem: {
    statement: [
      'Two binary trees are the same when they have exactly the same shape and every pair of matching nodes holds the same value.',
      'Given the roots `p` and `q` of two binary trees, return `true` if the trees are the same, and `false` otherwise. Either tree may be empty.',
      'In the examples, trees are written in level order with `null` for missing children.',
    ],
    examples: [
      { input: 'p = [4, 2, 6], q = [4, 2, 6]', output: 'true' },
      { input: 'p = [4, 2, null], q = [4, null, 2]', output: 'false', note: 'Same values, but the 2 hangs off a different side.' },
    ],
    constraints: ['0 <= number of nodes in each tree <= 100', '-10000 <= Node.val <= 10000'],
  },
  challenge: {
    entry: { python: 'is_same_tree', typescript: 'isSameTree' },
    params: [
      { name: 'p', type: 'tree' },
      { name: 'q', type: 'tree' },
    ],
    returns: 'json',
    starter: {
      python: `def is_same_tree(p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
    # Return True if both trees have the same shape and values.
    return False
`,
      typescript: `function isSameTree(p: TreeNode | null, q: TreeNode | null): boolean {
  // Return true if both trees have the same shape and values.
  return false;
}
`,
    },
    solution: {
      python: `def is_same_tree(p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
    if not p and not q:
        return True
    if not p or not q or p.val != q.val:
        return False
    return is_same_tree(p.left, q.left) and is_same_tree(p.right, q.right)
`,
      typescript: `function isSameTree(p: TreeNode | null, q: TreeNode | null): boolean {
  if (!p && !q) return true;
  if (!p || !q || p.val !== q.val) return false;
  return isSameTree(p.left, q.left) && isSameTree(p.right, q.right);
}
`,
    },
    tests: [
      { name: 'worked example', args: [[4, 2, 6], [4, 2, 6]], expected: true },
      { name: 'same values, different shape', args: [[4, 2, null], [4, null, 2]], expected: false },
      { name: 'both empty', args: [[], []], expected: true },
      { name: 'one empty', args: [[], [1]], expected: false },
      { name: 'single nodes differ', args: [[3], [8]], expected: false },
      { name: 'one leaf value differs', args: [[1, 2, 3], [1, 2, 4]], expected: false },
      { name: 'children swapped', args: [[1, 2, 3], [1, 3, 2]], expected: false },
      { name: 'deeper identical trees', args: [[5, 3, 8, 1, null, 7, 9], [5, 3, 8, 1, null, 7, 9]], expected: true },
      { name: 'one tree is a prefix of the other', args: [[1, 2], [1, 2, 3]], expected: false },
    ],
    hints: [
      'Compare the two roots first. Then the left subtrees must match each other and the right subtrees must match each other.',
      'Recurse on both trees at once. Handle the empty cases first: both empty is a match, only one empty is not.',
    ],
  },
};

export default problem;
