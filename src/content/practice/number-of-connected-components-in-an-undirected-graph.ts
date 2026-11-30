// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'number-of-connected-components-in-an-undirected-graph',
  source: { leetcode: 323, title: 'Number of Connected Components in an Undirected Graph' },
  title: 'Number of Connected Components in an Undirected Graph',
  difficulty: 'medium',
  category: 'Graph',
  pattern: 'Union find',
  problem: {
    statement: [
      'A phone network has `n` handsets numbered `0` to `n - 1`. The list `edges` holds pairs `[a, b]`, each meaning handsets `a` and `b` have a direct two-way link.',
      'Handsets can pass a message along through other handsets, so a group of handsets that can all reach each other, directly or indirectly, forms one cluster. A handset with no links is a cluster by itself.',
      'Return the number of clusters.',
    ],
    examples: [
      { input: 'n = 6, edges = [[0, 1], [2, 3], [3, 4]]', output: '3', note: 'The clusters are {0, 1}, {2, 3, 4} and {5}.' },
      { input: 'n = 5, edges = [[0, 1], [1, 2], [3, 4], [2, 0]]', output: '2' },
    ],
    constraints: ['1 <= n <= 2000', '0 <= edges.length <= 5000', '0 <= a, b < n and a != b'],
  },
  challenge: {
    entry: { python: 'count_components', typescript: 'countComponents' },
    params: [
      { name: 'n', type: 'json' },
      { name: 'edges', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def count_components(n: int, edges: list[list[int]]) -> int:
    # Return the number of connected groups of nodes.
    return 0
`,
      typescript: `function countComponents(n: number, edges: number[][]): number {
  // Return the number of connected groups of nodes.
  return 0;
}
`,
    },
    solution: {
      python: `def count_components(n: int, edges: list[list[int]]) -> int:
    parent = list(range(n))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    clusters = n
    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            clusters -= 1  # two clusters merged into one
    return clusters
`,
      typescript: `function countComponents(n: number, edges: number[][]): number {
  const parent: number[] = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  let clusters = n;
  for (const [a, b] of edges) {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      parent[ra] = rb;
      clusters--; // two clusters merged into one
    }
  }
  return clusters;
}
`,
    },
    tests: [
      { name: 'worked example', args: [6, [[0, 1], [2, 3], [3, 4]]], expected: 3 },
      { name: 'cycle inside a cluster', args: [5, [[0, 1], [1, 2], [3, 4], [2, 0]]], expected: 2 },
      { name: 'single handset', args: [1, []], expected: 1 },
      { name: 'no links at all', args: [4, []], expected: 4 },
      { name: 'one chain', args: [3, [[0, 1], [1, 2]]], expected: 1 },
      { name: 'chain given in reverse', args: [5, [[4, 3], [3, 2], [2, 1], [1, 0]]], expected: 1 },
      { name: 'pairs plus a loner', args: [7, [[0, 6], [1, 5], [2, 4]]], expected: 4 },
      { name: 'same link listed twice', args: [3, [[0, 1], [0, 1]]], expected: 2 },
    ],
    hints: [
      'Start by counting every node as its own cluster. Each link that joins two different clusters reduces the count by one.',
      'Union find tells you quickly whether two nodes are already in the same cluster. A depth-first search from each unvisited node also works.',
      'A link between two nodes that are already connected must not change the count.',
    ],
  },
};

export default problem;
