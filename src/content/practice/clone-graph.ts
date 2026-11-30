// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain, with the graph value type.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'clone-graph',
  source: { leetcode: 133, title: 'Clone Graph' },
  title: 'Clone Graph',
  difficulty: 'medium',
  category: 'Graph',
  pattern: 'BFS with a map',
  problem: {
    statement: [
      'A connected, undirected graph is made of `Node` objects. Each node has a number `val` and a list `neighbors`. You are handed one node of it, or `null` when the graph is empty.',
      'Return a deep copy: brand new nodes with the same values and the same connections. No node in your copy may be one of the original nodes.',
      'The tests describe a graph as an adjacency list `adjList`, where node `i + 1` is linked to the nodes in `adjList[i]`. Your function receives node 1.',
    ],
    examples: [
      { input: 'adjList = [[2, 3], [1, 3], [1, 2]]', output: '[[2, 3], [1, 3], [1, 2]]', note: 'Three nodes, each linked to the other two.' },
      { input: 'adjList = [[2], [1]]', output: '[[2], [1]]' },
    ],
    constraints: ['0 <= number of nodes <= 100', 'Node values are 1 to n, each used once', 'No repeated edges and no node links to itself'],
  },
  challenge: {
    entry: { python: 'clone_graph', typescript: 'cloneGraph' },
    params: [{ name: 'adjList', type: 'graph' }],
    returns: 'graph',
    starter: {
      python: `# class Node:
#     def __init__(self, val=0, neighbors=None):
#         self.val = val
#         self.neighbors = neighbors if neighbors is not None else []

def clone_graph(node: Optional[Node]) -> Optional[Node]:
    # Return a deep copy of the graph that node belongs to.
    return node
`,
      typescript: `// class Node { val: number; neighbors: Node[] }

function cloneGraph(node: Node | null): Node | null {
  // Return a deep copy of the graph that node belongs to.
  return node;
}
`,
    },
    solution: {
      python: `def clone_graph(node: Optional[Node]) -> Optional[Node]:
    if node is None:
        return None
    copies = {node: Node(node.val)}  # original -> copy
    queue = deque([node])
    while queue:
        cur = queue.popleft()
        for nb in cur.neighbors:
            if nb not in copies:
                copies[nb] = Node(nb.val)
                queue.append(nb)
            copies[cur].neighbors.append(copies[nb])
    return copies[node]
`,
      typescript: `function cloneGraph(node: Node | null): Node | null {
  if (!node) return null;
  const copies = new Map<Node, Node>([[node, new Node(node.val)]]); // original -> copy
  const queue: Node[] = [node];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const nb of cur.neighbors) {
      if (!copies.has(nb)) {
        copies.set(nb, new Node(nb.val));
        queue.push(nb);
      }
      copies.get(cur)!.neighbors.push(copies.get(nb)!);
    }
  }
  return copies.get(node)!;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[2, 3], [1, 3], [1, 2]]], expected: [[2, 3], [1, 3], [1, 2]] },
      { name: 'two nodes', args: [[[2], [1]]], expected: [[2], [1]] },
      { name: 'empty graph', args: [[]], expected: [] },
      { name: 'one lonely node', args: [[[]]], expected: [[]] },
      { name: 'a path', args: [[[2], [1, 3], [2, 4], [3]]], expected: [[2], [1, 3], [2, 4], [3]] },
      { name: 'a square loop', args: [[[2, 4], [1, 3], [2, 4], [3, 1]]], expected: [[2, 4], [1, 3], [2, 4], [3, 1]] },
      { name: 'a star', args: [[[2, 3, 4, 5], [1], [1], [1], [1]]], expected: [[2, 3, 4, 5], [1], [1], [1], [1]] },
    ],
    hints: [
      'Returning the node you were given is not a copy. Every node you return must be created with `Node(...)`.',
      'Keep a map from each original node to its copy. It tells you whether a node was already copied, which stops you looping around cycles.',
      'Walk the graph with a queue or recursion. For each neighbor, create its copy if it is new, then append that copy to the current copy\'s neighbors.',
    ],
  },
};

export default problem;
