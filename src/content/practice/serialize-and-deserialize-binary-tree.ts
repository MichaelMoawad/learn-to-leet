// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: codec (decode(encode(tree)) round trip).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'serialize-and-deserialize-binary-tree',
  source: { leetcode: 297, title: 'Serialize and Deserialize Binary Tree' },
  title: 'Serialize and Deserialize Binary Tree',
  difficulty: 'hard',
  category: 'Tree',
  pattern: 'Preorder with markers',
  problem: {
    statement: [
      'A game saves its skill trees to disk as plain text and needs to load them back exactly as they were.',
      'Write a `Codec` class with `serialize(root)`, which turns a binary tree into a string, and `deserialize(data)`, which rebuilds the same tree from that string. The format is yours to design, but the rebuilt tree must have the same shape and values, including missing children.',
      'Each test serializes the tree, deserializes the result and expects the original tree back.',
    ],
    examples: [
      { input: 'root = [6, 2, 9]', output: '[6, 2, 9]' },
      { input: 'root = [4, null, 7, 5]', output: '[4, null, 7, 5]', note: 'The missing left child of 4 must not shift 7 or 5 to the wrong place.' },
    ],
    constraints: ['0 <= number of nodes <= 500', '-1000 <= node.val <= 1000'],
  },
  challenge: {
    entry: { python: 'Codec', typescript: 'Codec' },
    params: [{ name: 'root', type: 'tree' }],
    returns: 'tree',
    codec: { className: 'Codec', encode: 'serialize', decode: 'deserialize', valueType: 'tree' },
    starter: {
      python: `class Codec:
    def serialize(self, root: Optional[TreeNode]) -> str:
        # Turn the tree into a string.
        return ""

    def deserialize(self, data: str) -> Optional[TreeNode]:
        # Rebuild the tree from the string.
        return None
`,
      typescript: `class Codec {
  serialize(root: TreeNode | null): string {
    // Turn the tree into a string.
    return '';
  }

  deserialize(data: string): TreeNode | null {
    // Rebuild the tree from the string.
    return null;
  }
}
`,
    },
    solution: {
      python: `class Codec:
    def serialize(self, root: Optional[TreeNode]) -> str:
        # Preorder walk, with "#" standing in for every missing child.
        out = []

        def walk(node):
            if node is None:
                out.append("#")
                return
            out.append(str(node.val))
            walk(node.left)
            walk(node.right)

        walk(root)
        return ",".join(out)

    def deserialize(self, data: str) -> Optional[TreeNode]:
        tokens = iter(data.split(","))

        def build():
            tok = next(tokens)
            if tok == "#":
                return None
            node = TreeNode(int(tok))
            node.left = build()
            node.right = build()
            return node

        return build()
`,
      typescript: `class Codec {
  serialize(root: TreeNode | null): string {
    // Preorder walk, with "#" standing in for every missing child.
    const out: string[] = [];
    const walk = (node: TreeNode | null): void => {
      if (node === null) {
        out.push('#');
        return;
      }
      out.push(String(node.val));
      walk(node.left);
      walk(node.right);
    };
    walk(root);
    return out.join(',');
  }

  deserialize(data: string): TreeNode | null {
    const tokens = data.split(',');
    let i = 0;
    const build = (): TreeNode | null => {
      const tok = tokens[i++];
      if (tok === '#') return null;
      const node = new TreeNode(Number(tok));
      node.left = build();
      node.right = build();
      return node;
    };
    return build();
  }
}
`,
    },
    tests: [
      { name: 'worked example', args: [[6, 2, 9]], expected: [6, 2, 9] },
      { name: 'gap on the left', args: [[4, null, 7, 5]], expected: [4, null, 7, 5] },
      { name: 'empty tree', args: [[]], expected: [] },
      { name: 'single node', args: [[8]], expected: [8] },
      { name: 'negative values', args: [[-1, -20, -3]], expected: [-1, -20, -3] },
      { name: 'duplicate values', args: [[7, 7, 7, 7]], expected: [7, 7, 7, 7] },
      { name: 'right-leaning chain', args: [[2, null, 3, null, 4, null, 5]], expected: [2, null, 3, null, 4, null, 5] },
      { name: 'left-leaning chain', args: [[1, 2, null, 3]], expected: [1, 2, null, 3] },
      { name: 'uneven branches', args: [[8, 3, 10, 1, 6, null, 14]], expected: [8, 3, 10, 1, 6, null, 14] },
    ],
    hints: [
      'Level order with a placeholder for every gap works, but a depth-first walk is shorter to code in both directions.',
      'Walk in preorder and write a marker such as `#` for each missing child. That alone pins down the shape, so the string can be read back left to right.',
      'When decoding, read one token at a time from a shared position: a marker returns null, a number creates a node whose left and right come from the next two recursive reads.',
    ],
  },
};

export default problem;
