// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'kth-smallest-element-in-a-bst',
  source: { leetcode: 230, title: 'Kth Smallest Element in a BST' },
  title: 'Kth Smallest Element in a BST',
  difficulty: 'medium',
  category: 'Tree',
  pattern: 'Inorder walk',
  problem: {
    statement: [
      'A scoreboard stores player scores in a binary search tree. Given the tree and a number `k`, return the score that ranks k-th from the bottom, counting from 1.',
      'All scores in the tree are distinct, and `k` is always a valid rank. You do not need to look at every node if you can stop as soon as the answer is found.',
    ],
    examples: [
      { input: 'root = [5, 3, 8, 2, 4, 7, 9], k = 4', output: '5', note: 'Sorted scores are 2, 3, 4, 5, 7, 8, 9.' },
      { input: 'root = [0, -4, 3, -6, -1], k = 3', output: '-1' },
    ],
    constraints: ['1 <= k <= number of nodes <= 10000', '-100000 <= node.val <= 100000', 'All values are distinct'],
  },
  challenge: {
    entry: { python: 'kth_smallest', typescript: 'kthSmallest' },
    params: [
      { name: 'root', type: 'tree' },
      { name: 'k', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def kth_smallest(root: Optional[TreeNode], k: int) -> int:
    # Return the k-th smallest value, counting from 1.
    return 0
`,
      typescript: `function kthSmallest(root: TreeNode | null, k: number): number {
  // Return the k-th smallest value, counting from 1.
  return 0;
}
`,
    },
    solution: {
      python: `def kth_smallest(root: Optional[TreeNode], k: int) -> int:
    # Iterative inorder walk: values come out in sorted order, stop at the k-th.
    stack = []
    node = root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        k -= 1
        if k == 0:
            return node.val
        node = node.right
    return -1
`,
      typescript: `function kthSmallest(root: TreeNode | null, k: number): number {
  // Iterative inorder walk: values come out in sorted order, stop at the k-th.
  const stack: TreeNode[] = [];
  let node = root;
  while (stack.length > 0 || node !== null) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop()!;
    k--;
    if (k === 0) return node.val;
    node = node.right;
  }
  return -1;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[5, 3, 8, 2, 4, 7, 9], 4], expected: 5 },
      { name: 'negative values', args: [[0, -4, 3, -6, -1], 3], expected: -1 },
      { name: 'single node', args: [[1], 1], expected: 1 },
      { name: 'smallest of all', args: [[5, 3, 8, 2, 4, 7, 9], 1], expected: 2 },
      { name: 'largest of all', args: [[5, 3, 8, 2, 4, 7, 9], 7], expected: 9 },
      { name: 'left-leaning chain', args: [[4, 3, null, 2, null, 1], 2], expected: 2 },
      { name: 'right-leaning chain', args: [[1, null, 2, null, 3], 3], expected: 3 },
    ],
    hints: [
      'An inorder walk of a binary search tree visits values from smallest to largest.',
      'Count nodes as you visit them and return the moment the count reaches `k`. An explicit stack makes stopping early easy.',
      'Go as far left as possible first, pop one node, count it, then move to its right child and repeat.',
    ],
  },
};

export default problem;
