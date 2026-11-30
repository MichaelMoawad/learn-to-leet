// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'graph-valid-tree',
  source: { leetcode: 261, title: 'Graph Valid Tree' },
  title: 'Graph Valid Tree',
  difficulty: 'medium',
  category: 'Graph',
  pattern: 'Union find',
  problem: {
    statement: [
      'A village has `n` huts numbered `0` to `n - 1`. A planner proposes footpaths between them, given as `edges`, a list of pairs `[a, b]`. Each footpath can be walked in both directions.',
      'The planner wants a network where every hut can be reached from every other hut, and where there is exactly one way to walk between any two huts. Return `true` if the proposed footpaths make such a network, and `false` otherwise.',
      'There are no duplicate paths and no path joins a hut to itself.',
    ],
    examples: [
      { input: 'n = 4, edges = [[2, 0], [0, 1], [1, 3]]', output: 'true', note: 'A single chain of huts.' },
      { input: 'n = 5, edges = [[0, 1], [1, 2], [2, 0], [3, 4]]', output: 'false', note: 'Huts 0, 1, 2 form a loop and huts 3, 4 are cut off from them.' },
    ],
    constraints: ['1 <= n <= 2000', '0 <= edges.length <= 5000', '0 <= a, b < n and a != b'],
  },
  challenge: {
    entry: { python: 'valid_tree', typescript: 'validTree' },
    params: [
      { name: 'n', type: 'json' },
      { name: 'edges', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def valid_tree(n: int, edges: list[list[int]]) -> bool:
    # Return True if the edges connect all n nodes with no cycle.
    return False
`,
      typescript: `function validTree(n: number, edges: number[][]): boolean {
  // Return true if the edges connect all n nodes with no cycle.
  return false;
}
`,
    },
    solution: {
      python: `def valid_tree(n: int, edges: list[list[int]]) -> bool:
    # A tree on n nodes has exactly n - 1 edges.
    if len(edges) != n - 1:
        return False

    parent = list(range(n))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra == rb:
            return False  # this edge closes a loop
        parent[ra] = rb
    return True
`,
      typescript: `function validTree(n: number, edges: number[][]): boolean {
  // A tree on n nodes has exactly n - 1 edges.
  if (edges.length !== n - 1) return false;

  const parent: number[] = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  for (const [a, b] of edges) {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return false; // this edge closes a loop
    parent[ra] = rb;
  }
  return true;
}
`,
    },
    tests: [
      { name: 'worked example', args: [4, [[2, 0], [0, 1], [1, 3]]], expected: true },
      { name: 'loop plus a cut off pair', args: [5, [[0, 1], [1, 2], [2, 0], [3, 4]]], expected: false },
      { name: 'single hut', args: [1, []], expected: true },
      { name: 'two huts, no path', args: [2, []], expected: false },
      { name: 'two huts, one path', args: [2, [[0, 1]]], expected: true },
      { name: 'triangle', args: [3, [[0, 1], [1, 2], [0, 2]]], expected: false },
      { name: 'two separate pairs', args: [4, [[0, 1], [2, 3]]], expected: false },
      { name: 'right edge count but a loop', args: [4, [[0, 1], [1, 2], [0, 2]]], expected: false },
      { name: 'star shape', args: [5, [[3, 0], [3, 1], [3, 2], [3, 4]]], expected: true },
    ],
    hints: [
      'A graph is a tree exactly when it is connected and has no cycle. A quick count of the edges rules out many inputs first.',
      'A tree on n nodes has exactly n - 1 edges. Fewer means disconnected, more means a cycle.',
      'The edge count alone is not enough: a loop plus an isolated node also has n - 1 edges. Use union find or a traversal to confirm there is no cycle.',
    ],
  },
};

export default problem;
