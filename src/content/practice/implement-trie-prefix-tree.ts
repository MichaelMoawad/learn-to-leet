// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: design (a class driven by operations).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'implement-trie-prefix-tree',
  source: { leetcode: 208, title: 'Implement Trie (Prefix Tree)' },
  title: 'Implement Trie (Prefix Tree)',
  difficulty: 'medium',
  category: 'Tree',
  pattern: 'Trie',
  problem: {
    statement: [
      'Build a `Trie` class that stores lowercase words and answers questions about them quickly.',
      '- `insert(word)` adds a word.\n- `search(word)` returns whether that exact word was added.\n- `startsWith(prefix)` returns whether any added word begins with `prefix`.',
      'Each test creates one `Trie`, then makes the calls in `operations` with the matching `args`. The expected list has one result per call, `null` for the constructor and for `insert`.',
    ],
    examples: [
      {
        input: 'operations = ["Trie", "insert", "search", "search", "startsWith"], args = [[], ["plan"], ["plan"], ["pla"], ["pla"]]',
        output: '[null, null, true, false, true]',
        note: '"pla" was never added as a word, but "plan" starts with it.',
      },
    ],
    constraints: ['1 <= word.length, prefix.length <= 2000', 'Words and prefixes use only a to z', 'At most 30000 calls in total'],
  },
  challenge: {
    entry: { python: 'Trie', typescript: 'Trie' },
    params: [
      { name: 'operations', type: 'json' },
      { name: 'args', type: 'json' },
    ],
    returns: 'json',
    design: { className: 'Trie' },
    starter: {
      python: `class Trie:
    def __init__(self):
        pass

    def insert(self, word: str) -> None:
        pass

    def search(self, word: str) -> bool:
        pass

    def startsWith(self, prefix: str) -> bool:
        pass
`,
      typescript: `class Trie {
  constructor() {}

  insert(word: string): void {}

  search(word: string): boolean {
    return false;
  }

  startsWith(prefix: string): boolean {
    return false;
  }
}
`,
    },
    solution: {
      python: `class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word: str) -> None:
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True

    def _walk(self, text):
        node = self.root
        for ch in text:
            if ch not in node:
                return None
            node = node[ch]
        return node

    def search(self, word: str) -> bool:
        node = self._walk(word)
        return node is not None and "$" in node

    def startsWith(self, prefix: str) -> bool:
        return self._walk(prefix) is not None
`,
      typescript: `interface TrieNode {
  children: Map<string, TrieNode>;
  end: boolean;
}

class Trie {
  private root: TrieNode = { children: new Map(), end: false };

  insert(word: string): void {
    let node = this.root;
    for (const ch of word) {
      let next = node.children.get(ch);
      if (!next) {
        next = { children: new Map(), end: false };
        node.children.set(ch, next);
      }
      node = next;
    }
    node.end = true;
  }

  private walk(text: string): TrieNode | null {
    let node: TrieNode | undefined = this.root;
    for (const ch of text) {
      node = node.children.get(ch);
      if (!node) return null;
    }
    return node;
  }

  search(word: string): boolean {
    return this.walk(word)?.end ?? false;
  }

  startsWith(prefix: string): boolean {
    return this.walk(prefix) !== null;
  }
}
`,
    },
    tests: [
      {
        name: 'worked example',
        args: [['Trie', 'insert', 'search', 'search', 'startsWith'], [[], ['plan'], ['plan'], ['pla'], ['pla']]],
        expected: [null, null, true, false, true],
      },
      { name: 'empty trie', args: [['Trie', 'search', 'startsWith'], [[], ['a'], ['a']]], expected: [null, false, false] },
      {
        name: 'a prefix becomes a word later',
        args: [['Trie', 'insert', 'search', 'insert', 'search'], [[], ['card'], ['car'], ['car'], ['car']]],
        expected: [null, null, false, null, true],
      },
      {
        name: 'longer than any word',
        args: [['Trie', 'insert', 'search', 'startsWith'], [[], ['go'], ['goal'], ['goa']]],
        expected: [null, null, false, false],
      },
      {
        name: 'branching words',
        args: [['Trie', 'insert', 'insert', 'insert', 'startsWith', 'search', 'search', 'startsWith'], [[], ['tea'], ['ten'], ['to'], ['te'], ['ten'], ['to'], ['tx']]],
        expected: [null, null, null, null, true, true, true, false],
      },
      {
        name: 'a whole word is its own prefix',
        args: [['Trie', 'insert', 'startsWith', 'insert', 'search'], [[], ['z'], ['z'], ['z'], ['z']]],
        expected: [null, null, true, null, true],
      },
    ],
    hints: [
      'Give each node a map from letter to child node, plus a flag that says "a word ends here".',
      '`search` and `startsWith` walk the same path. They differ only in whether the last node must have the end flag set.',
    ],
  },
};

export default problem;
