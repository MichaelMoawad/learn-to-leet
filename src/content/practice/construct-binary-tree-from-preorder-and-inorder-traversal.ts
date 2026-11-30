// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'construct-binary-tree-from-preorder-and-inorder-traversal',
  source: { leetcode: 105, title: 'Construct Binary Tree from Preorder and Inorder Traversal' },
  title: 'Construct Binary Tree from Preorder and Inorder Traversal',
  difficulty: 'medium',
  category: 'Tree',
  pattern: 'Split on the root',
  problem: {
    statement: [
      'A hiker photographed a tree of trail junctions twice: once listing each junction before its branches (preorder, root then left then right), and once listing the left branch, then the junction, then the right branch (inorder).',
      'Given both lists, rebuild the tree and return its root. All junction labels are distinct, and both lists describe the same tree.',
      'The answer is shown in level order, with `null` for missing children.',
    ],
    examples: [
      { input: 'preorder = [8, 3, 1, 6, 10], inorder = [1, 3, 6, 8, 10]', output: '[8, 3, 10, 1, 6]' },
      { input: 'preorder = [5, 2, 4, 3], inorder = [2, 4, 5, 3]', output: '[5, 2, 3, null, 4]', note: 'Node 4 hangs off the right of node 2.' },
    ],
    constraints: ['1 <= preorder.length <= 3000', 'inorder.length == preorder.length', 'All values are distinct, -3000 <= value <= 3000'],
  },
  challenge: {
    entry: { python: 'build_tree', typescript: 'buildTree' },
    params: [
      { name: 'preorder', type: 'json' },
      { name: 'inorder', type: 'json' },
    ],
    returns: 'tree',
    starter: {
      python: `def build_tree(preorder: list[int], inorder: list[int]) -> Optional[TreeNode]:
    # Return the root of the rebuilt tree.
    return None
`,
      typescript: `function buildTree(preorder: number[], inorder: number[]): TreeNode | null {
  // Return the root of the rebuilt tree.
  return null;
}
`,
    },
    solution: {
      python: `def build_tree(preorder: list[int], inorder: list[int]) -> Optional[TreeNode]:
    pos = {v: i for i, v in enumerate(inorder)}
    nxt = 0  # next root to take from preorder

    def build(lo, hi):
        nonlocal nxt
        if lo > hi:
            return None
        node = TreeNode(preorder[nxt])
        nxt += 1
        mid = pos[node.val]
        # Preorder visits the whole left branch before the right one.
        node.left = build(lo, mid - 1)
        node.right = build(mid + 1, hi)
        return node

    return build(0, len(inorder) - 1)
`,
      typescript: `function buildTree(preorder: number[], inorder: number[]): TreeNode | null {
  const pos = new Map<number, number>();
  inorder.forEach((v, i) => pos.set(v, i));
  let next = 0; // next root to take from preorder

  const build = (lo: number, hi: number): TreeNode | null => {
    if (lo > hi) return null;
    const node = new TreeNode(preorder[next++]);
    const mid = pos.get(node.val)!;
    // Preorder visits the whole left branch before the right one.
    node.left = build(lo, mid - 1);
    node.right = build(mid + 1, hi);
    return node;
  };

  return build(0, inorder.length - 1);
}
`,
    },
    tests: [
      { name: 'worked example', args: [[8, 3, 1, 6, 10], [1, 3, 6, 8, 10]], expected: [8, 3, 10, 1, 6] },
      { name: 'inner right child', args: [[5, 2, 4, 3], [2, 4, 5, 3]], expected: [5, 2, 3, null, 4] },
      { name: 'single node', args: [[5], [5]], expected: [5] },
      { name: 'left-leaning chain', args: [[3, 2, 1], [1, 2, 3]], expected: [3, 2, null, 1] },
      { name: 'right-leaning chain', args: [[1, 2, 3], [1, 2, 3]], expected: [1, null, 2, null, 3] },
      { name: 'perfect tree', args: [[4, 2, 1, 3, 6, 5, 7], [1, 2, 3, 4, 5, 6, 7]], expected: [4, 2, 6, 1, 3, 5, 7] },
      { name: 'negative and zero values', args: [[0, -5, -2, 9], [-5, -2, 0, 9]], expected: [0, -5, 9, null, -2] },
    ],
    hints: [
      'The first preorder value is always the root. Find it in inorder: everything to its left is the left branch, everything to its right is the right branch.',
      'Searching inorder for each root costs a scan every time. Put value to index in a map first.',
      'Do not slice the arrays. Keep one running pointer into preorder and pass inorder bounds, building left before right so the pointer lines up.',
    ],
  },
};

export default problem;
