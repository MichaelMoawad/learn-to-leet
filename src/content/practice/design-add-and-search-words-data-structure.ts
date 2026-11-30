// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: design (a class driven by operations).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'design-add-and-search-words-data-structure',
  source: { leetcode: 211, title: 'Design Add and Search Words Data Structure' },
  title: 'Design Add and Search Words Data Structure',
  difficulty: 'medium',
  category: 'Tree',
  pattern: 'Trie with wildcard',
  problem: {
    statement: [
      'Build a `WordDictionary` class for a crossword helper. It stores lowercase words and can look them up even when some letters are unknown.',
      '- `addWord(word)` stores a word.\n- `search(pattern)` returns whether any stored word matches `pattern`. A `.` in the pattern stands for any single letter, and every other character must match exactly. The word and the pattern must have the same length.',
      'Each test creates one `WordDictionary`, then makes the calls in `operations` with the matching `args`. The expected list has one result per call, `null` for the constructor and for `addWord`.',
    ],
    examples: [
      {
        input: 'operations = ["WordDictionary", "addWord", "addWord", "search", "search", "search"], args = [[], ["moon"], ["mood"], ["moo"], ["mo.d"], ["...."]]',
        output: '[null, null, null, false, true, true]',
        note: '"moo" is shorter than every stored word, so it matches nothing.',
      },
    ],
    constraints: ['1 <= word.length <= 25', '1 <= pattern.length <= 25', 'Words use only a to z, patterns use a to z and .', 'At most 10000 calls in total'],
  },
  challenge: {
    entry: { python: 'WordDictionary', typescript: 'WordDictionary' },
    params: [
      { name: 'operations', type: 'json' },
      { name: 'args', type: 'json' },
    ],
    returns: 'json',
    design: { className: 'WordDictionary' },
    starter: {
      python: `class WordDictionary:
    def __init__(self):
        pass

    def addWord(self, word: str) -> None:
        pass

    def search(self, pattern: str) -> bool:
        pass
`,
      typescript: `class WordDictionary {
  constructor() {}

  addWord(word: string): void {}

  search(pattern: string): boolean {
    return false;
  }
}
`,
    },
    solution: {
      python: `class WordDictionary:
    def __init__(self):
        self.root = {}

    def addWord(self, word: str) -> None:
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True

    def search(self, pattern: str) -> bool:
        def go(node, i):
            if i == len(pattern):
                return "$" in node
            ch = pattern[i]
            if ch == ".":
                # A wildcard tries every child branch.
                return any(go(child, i + 1) for key, child in node.items() if key != "$")
            return ch in node and go(node[ch], i + 1)

        return go(self.root, 0)
`,
      typescript: `interface WordNode {
  children: Map<string, WordNode>;
  end: boolean;
}

class WordDictionary {
  private root: WordNode = { children: new Map(), end: false };

  addWord(word: string): void {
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

  search(pattern: string): boolean {
    const go = (node: WordNode, i: number): boolean => {
      if (i === pattern.length) return node.end;
      const ch = pattern[i];
      if (ch === '.') {
        // A wildcard tries every child branch.
        for (const child of node.children.values()) {
          if (go(child, i + 1)) return true;
        }
        return false;
      }
      const next = node.children.get(ch);
      return next !== undefined && go(next, i + 1);
    };
    return go(this.root, 0);
  }
}
`,
    },
    tests: [
      {
        name: 'worked example',
        args: [['WordDictionary', 'addWord', 'addWord', 'search', 'search', 'search'], [[], ['moon'], ['mood'], ['moo'], ['mo.d'], ['....']]],
        expected: [null, null, null, false, true, true],
      },
      { name: 'empty dictionary', args: [['WordDictionary', 'search', 'search'], [[], ['a'], ['.']]], expected: [null, false, false] },
      {
        name: 'single letter wildcard',
        args: [['WordDictionary', 'addWord', 'search', 'search', 'search'], [[], ['a'], ['.'], ['..'], ['b']]],
        expected: [null, null, true, false, false],
      },
      {
        name: 'leading wildcard',
        args: [['WordDictionary', 'addWord', 'search', 'search'], [[], ['cat'], ['.at'], ['.ot']]],
        expected: [null, null, true, false],
      },
      {
        name: 'first branch fails, second succeeds',
        args: [['WordDictionary', 'addWord', 'addWord', 'search', 'search'], [[], ['bat'], ['cog'], ['.og'], ['.ig']]],
        expected: [null, null, null, true, false],
      },
      {
        name: 'prefix is not a word',
        args: [['WordDictionary', 'addWord', 'search', 'search', 'addWord', 'search'], [[], ['plane'], ['plan'], ['plan.'], ['plan'], ['plan']]],
        expected: [null, null, false, true, null, true],
      },
      {
        name: 'all wildcards need equal length',
        args: [['WordDictionary', 'addWord', 'addWord', 'search', 'search', 'search'], [[], ['to'], ['tin'], ['..'], ['...'], ['....']]],
        expected: [null, null, null, true, true, false],
      },
    ],
    hints: [
      'A plain trie handles exact words. Store each word letter by letter, with a flag on the node where a word ends.',
      'Search recursively, one pattern character at a time. A normal letter follows one child, while `.` has to try every child.',
      'Only report success when the pattern is used up and the current node is flagged as the end of a word. Matching a prefix is not enough.',
    ],
  },
};

export default problem;
