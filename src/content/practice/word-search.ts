// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'word-search',
  source: { leetcode: 79, title: 'Word Search' },
  title: 'Word Search',
  difficulty: 'medium',
  category: 'Matrix',
  pattern: 'Backtracking DFS',
  problem: {
    statement: [
      'A puzzle book prints a grid of letters, called `board`, and asks readers to find a `word` by tracing a path through it.',
      'The path starts on any cell and moves one step at a time to the cell directly above, below, left or right of the current one. Diagonal moves are not allowed, and a single cell may not be used twice in the same path.',
      'Return `true` if `word` can be spelled this way, and `false` otherwise.',
    ],
    examples: [
      {
        input: 'board = [["c", "a", "t"], ["o", "r", "e"], ["d", "n", "s"]], word = "cares"',
        output: 'true',
        note: 'Path: top-left c, then a, r, e, and the s in the bottom-right corner.',
      },
      {
        input: 'board = [["c", "a", "t"], ["o", "r", "e"], ["d", "n", "s"]], word = "cone"',
        output: 'false',
        note: 'The o has no n directly next to it, only a diagonal one.',
      },
    ],
    constraints: ['1 <= board.length, board[i].length <= 6', '1 <= word.length <= 15', 'board and word use lowercase English letters only'],
  },
  challenge: {
    entry: { python: 'exist', typescript: 'exist' },
    params: [
      { name: 'board', type: 'json' },
      { name: 'word', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def exist(board: list[list[str]], word: str) -> bool:
    # Return True if word can be traced through adjacent cells without reusing one.
    pass
`,
      typescript: `function exist(board: string[][], word: string): boolean {
  // Return true if word can be traced through adjacent cells without reusing one.
  return false;
}
`,
    },
    solution: {
      python: `def exist(board: list[list[str]], word: str) -> bool:
    rows, cols = len(board), len(board[0])

    def dfs(r: int, c: int, i: int) -> bool:
        if i == len(word):
            return True
        if r < 0 or c < 0 or r >= rows or c >= cols or board[r][c] != word[i]:
            return False
        saved = board[r][c]
        board[r][c] = '#'  # mark as used on this path
        found = (dfs(r + 1, c, i + 1) or dfs(r - 1, c, i + 1)
                 or dfs(r, c + 1, i + 1) or dfs(r, c - 1, i + 1))
        board[r][c] = saved  # undo, so other paths can use this cell
        return found

    for r in range(rows):
        for c in range(cols):
            if dfs(r, c, 0):
                return True
    return False
`,
      typescript: `function exist(board: string[][], word: string): boolean {
  const rows = board.length;
  const cols = board[0].length;

  function dfs(r: number, c: number, i: number): boolean {
    if (i === word.length) return true;
    if (r < 0 || c < 0 || r >= rows || c >= cols || board[r][c] !== word[i]) return false;
    const saved = board[r][c];
    board[r][c] = '#'; // mark as used on this path
    const found =
      dfs(r + 1, c, i + 1) || dfs(r - 1, c, i + 1) || dfs(r, c + 1, i + 1) || dfs(r, c - 1, i + 1);
    board[r][c] = saved; // undo, so other paths can use this cell
    return found;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (dfs(r, c, 0)) return true;
    }
  }
  return false;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[['c', 'a', 't'], ['o', 'r', 'e'], ['d', 'n', 's']], 'cares'], expected: true },
      { name: 'diagonal step is not allowed', args: [[['c', 'a', 't'], ['o', 'r', 'e'], ['d', 'n', 's']], 'cone'], expected: false },
      { name: 'single cell match', args: [[['q']], 'q'], expected: true },
      { name: 'single cell mismatch', args: [[['q']], 'z'], expected: false },
      { name: 'a cell cannot be reused', args: [[['a', 'b']], 'aba'], expected: false },
      { name: 'dead end must be undone', args: [[['a', 'b', 'c'], ['a', 'a', 'd']], 'abad'], expected: true },
      { name: 'loop back to the start is blocked', args: [[['a', 'b', 'c'], ['a', 'a', 'd']], 'abca'], expected: false },
      { name: 'word uses every cell', args: [[['s', 'u'], ['n', 'p']], 'supn'], expected: true },
      { name: 'letters exist but not in a chain', args: [[['s', 'u'], ['n', 'p']], 'spun'], expected: false },
      { name: 'path wraps around a corner', args: [[['t', 'o', 'p'], ['x', 'x', 's']], 'tops'], expected: true },
    ],
    hints: [
      'Try every cell as a starting point, and at each step look at the four neighbours that match the next letter.',
      'Depth-first search with backtracking: mark the current cell as used before going deeper.',
      'Restore the cell after the recursive calls return. If you leave it marked, a later path that needs that cell will fail wrongly.',
    ],
  },
};

export default problem;
