// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'unique-paths',
  source: { leetcode: 62, title: 'Unique Paths' },
  title: 'Unique Paths',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Grid DP',
  problem: {
    statement: [
      'A cleaning robot sits in the top-left cell of a warehouse floor with `m` rows and `n` columns. Its charging dock is in the bottom-right cell.',
      'Each move the robot goes one cell down or one cell right, nothing else. Return the number of different routes from the top-left cell to the bottom-right cell.',
    ],
    examples: [
      { input: 'm = 2, n = 4', output: '4', note: 'The robot makes one move down, and the only choice is when to make it.' },
      { input: 'm = 3, n = 3', output: '6' },
    ],
    constraints: ['1 <= m, n <= 15', 'The answer fits in a 32-bit signed integer'],
  },
  challenge: {
    entry: { python: 'unique_paths', typescript: 'uniquePaths' },
    params: [
      { name: 'm', type: 'json' },
      { name: 'n', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def unique_paths(m: int, n: int) -> int:
    # Return the number of down/right routes from the top-left to the bottom-right.
    return 0
`,
      typescript: `function uniquePaths(m: number, n: number): number {
  // Return the number of down/right routes from the top-left to the bottom-right.
  return 0;
}
`,
    },
    solution: {
      python: `def unique_paths(m: int, n: int) -> int:
    # routes[c] is the number of routes into column c of the current row
    routes = [1] * n
    for _ in range(1, m):
        for c in range(1, n):
            routes[c] += routes[c - 1]
    return routes[-1]
`,
      typescript: `function uniquePaths(m: number, n: number): number {
  // routes[c] is the number of routes into column c of the current row
  const routes: number[] = new Array(n).fill(1);
  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) {
      routes[c] += routes[c - 1];
    }
  }
  return routes[n - 1];
}
`,
    },
    tests: [
      { name: 'worked example', args: [2, 4], expected: 4 },
      { name: 'square grid', args: [3, 3], expected: 6 },
      { name: 'single cell', args: [1, 1], expected: 1 },
      { name: 'single row', args: [1, 5], expected: 1 },
      { name: 'single column', args: [4, 1], expected: 1 },
      { name: 'two by two', args: [2, 2], expected: 2 },
      { name: 'wide grid', args: [3, 5], expected: 15 },
      { name: 'tall grid', args: [5, 3], expected: 15 },
      { name: 'four by four', args: [4, 4], expected: 20 },
    ],
    hints: [
      'A cell can only be entered from the cell above or the cell to the left. How do the route counts of those two relate to the cell itself?',
      'Fill a grid where each cell is the sum of the cell above and the cell to its left. The first row and first column are all 1.',
      'You only need one row at a time, so the table can shrink to a single array of length n.',
    ],
  },
};

export default problem;
