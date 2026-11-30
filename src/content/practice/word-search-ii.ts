// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain with compare anyOrder (result order does not matter).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'word-search-ii',
  source: { leetcode: 212, title: 'Word Search II' },
  title: 'Word Search II',
  difficulty: 'hard',
  category: 'Tree',
  pattern: 'Trie plus backtracking',
  problem: {
    statement: [
      'A grid of letters is laid out like a puzzle book page. Given the grid `board` and a list of `words`, return every word from the list that can be traced on the grid.',
      'A word is traced by starting at any cell and stepping to a neighbour above, below, left or right, one letter per step. A single cell may not be used twice within one word. Diagonal steps are not allowed. Each found word is returned once, in any order.',
    ],
    examples: [
      {
        input: 'board = [["s", "u", "n"], ["e", "a", "t"]], words = ["sea", "seat", "sun", "use", "tan", "sat"]',
        output: '["sea", "seat", "sun", "use"]',
        note: '"sat" needs a diagonal step and "tan" needs a diagonal step, so both are missing.',
      },
    ],
    constraints: ['1 <= rows, columns <= 12', '1 <= words.length <= 3000', '1 <= words[i].length <= 10', 'Letters are lowercase, and all words are distinct'],
  },
  challenge: {
    entry: { python: 'find_words', typescript: 'findWords' },
    params: [
      { name: 'board', type: 'json' },
      { name: 'words', type: 'json' },
    ],
    returns: 'json',
    compare: 'anyOrder',
    starter: {
      python: `def find_words(board: list[list[str]], words: list[str]) -> list[str]:
    # Return every word that can be traced on the board, in any order.
    return []
`,
      typescript: `function findWords(board: string[][], words: string[]): string[] {
  // Return every word that can be traced on the board, in any order.
  return [];
}
`,
    },
    solution: {
      python: `def find_words(board: list[list[str]], words: list[str]) -> list[str]:
    # Build a trie of all words so one board walk searches for every word at once.
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node["$"] = w

    rows, cols = len(board), len(board[0])
    found = []

    def dfs(r, c, parent):
        ch = board[r][c]
        node = parent[ch]
        word = node.pop("$", None)
        if word is not None:
            found.append(word)  # popping the marker means it cannot be found twice
        board[r][c] = "#"
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and board[nr][nc] in node:
                dfs(nr, nc, node)
        board[r][c] = ch
        if not node:
            del parent[ch]  # prune branches that are used up

    for r in range(rows):
        for c in range(cols):
            if board[r][c] in root:
                dfs(r, c, root)
    return found
`,
      typescript: `interface WordTrie {
  children: Map<string, WordTrie>;
  word: string | null;
}

function findWords(board: string[][], words: string[]): string[] {
  // Build a trie of all words so one board walk searches for every word at once.
  const root: WordTrie = { children: new Map(), word: null };
  for (const w of words) {
    let node = root;
    for (const ch of w) {
      let next = node.children.get(ch);
      if (!next) {
        next = { children: new Map(), word: null };
        node.children.set(ch, next);
      }
      node = next;
    }
    node.word = w;
  }

  const rows = board.length;
  const cols = board[0].length;
  const found: string[] = [];

  const dfs = (r: number, c: number, parent: WordTrie): void => {
    const ch = board[r][c];
    const node = parent.children.get(ch)!;
    if (node.word !== null) {
      found.push(node.word);
      node.word = null; // cannot be found twice
    }
    board[r][c] = '#';
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && node.children.has(board[nr][nc])) {
        dfs(nr, nc, node);
      }
    }
    board[r][c] = ch;
    if (node.children.size === 0) parent.children.delete(ch); // prune branches that are used up
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (root.children.has(board[r][c])) dfs(r, c, root);
    }
  }
  return found;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[['s', 'u', 'n'], ['e', 'a', 't']], ['sea', 'seat', 'sun', 'use', 'tan', 'sat']], expected: ['sea', 'seat', 'sun', 'use'] },
      {
        name: 'three by three grid',
        args: [[['c', 'a', 't'], ['o', 'r', 'e'], ['d', 'o', 'g']], ['cat', 'core', 'dog', 'tore', 'cod']],
        expected: ['cat', 'core', 'dog', 'cod'],
      },
      { name: 'single cell found', args: [[['a']], ['a']], expected: ['a'] },
      { name: 'single cell missing', args: [[['a']], ['b']], expected: [] },
      { name: 'cannot reuse a cell', args: [[['a', 'b']], ['aba', 'ab']], expected: ['ab'] },
      { name: 'repeated letters need distinct cells', args: [[['a', 'a']], ['aaa', 'aa']], expected: ['aa'] },
      { name: 'many paths, reported once', args: [[['a', 'b'], ['b', 'a']], ['ab', 'ba']], expected: ['ab', 'ba'] },
      { name: 'word longer than the grid', args: [[['x']], ['xx']], expected: [] },
    ],
    hints: [
      'Running a separate search for each word repeats a lot of work. Words that share a prefix could share the walk.',
      'Put all the words in a trie, then do one depth-first walk from every cell, following only letters the trie allows.',
      'Mark a cell as used while you are inside it and restore it on the way out. Clear a word from the trie once found so it is not returned twice.',
    ],
  },
};

export default problem;
