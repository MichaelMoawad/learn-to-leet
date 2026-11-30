// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: inPlace (the mutated matrix is judged).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'set-matrix-zeroes',
  source: { leetcode: 73, title: 'Set Matrix Zeroes' },
  title: 'Set Matrix Zeroes',
  difficulty: 'medium',
  category: 'Matrix',
  pattern: 'Flags in first row',
  problem: {
    statement: [
      'A spreadsheet of readings is stored as an `m` by `n` grid called `matrix`. Wherever a cell holds `0`, the whole row and the whole column of that cell must be wiped to `0`.',
      'Change `matrix` itself. Your function returns nothing; the tests read `matrix` after it finishes. Aim for constant extra space by reusing the grid to remember which rows and columns to wipe.',
    ],
    examples: [
      { input: 'matrix = [[3, 8, 5], [6, 0, 2], [7, 4, 9]]', output: '[[3, 0, 5], [0, 0, 0], [7, 0, 9]]', note: 'The single zero clears row 1 and column 1.' },
      { input: 'matrix = [[1, 2], [3, 4]]', output: '[[1, 2], [3, 4]]' },
    ],
    constraints: ['1 <= m, n <= 20', '-1000 <= matrix[i][j] <= 1000'],
  },
  challenge: {
    entry: { python: 'set_zeroes', typescript: 'setZeroes' },
    params: [{ name: 'matrix', type: 'json' }],
    returns: 'json',
    inPlace: 0,
    starter: {
      python: `def set_zeroes(matrix: list[list[int]]) -> None:
    # Zero every row and column that contains a 0, in place.
    pass
`,
      typescript: `function setZeroes(matrix: number[][]): void {
  // Zero every row and column that contains a 0, in place.
}
`,
    },
    solution: {
      python: `def set_zeroes(matrix: list[list[int]]) -> None:
    rows, cols = len(matrix), len(matrix[0])
    first_row_zero = any(matrix[0][j] == 0 for j in range(cols))
    first_col_zero = any(matrix[i][0] == 0 for i in range(rows))
    # Use the first row and column as marker flags.
    for i in range(1, rows):
        for j in range(1, cols):
            if matrix[i][j] == 0:
                matrix[i][0] = 0
                matrix[0][j] = 0
    for i in range(1, rows):
        for j in range(1, cols):
            if matrix[i][0] == 0 or matrix[0][j] == 0:
                matrix[i][j] = 0
    # The flags themselves are cleared last, using the saved booleans.
    if first_row_zero:
        for j in range(cols):
            matrix[0][j] = 0
    if first_col_zero:
        for i in range(rows):
            matrix[i][0] = 0
`,
      typescript: `function setZeroes(matrix: number[][]): void {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const firstRowZero = matrix[0].some((v) => v === 0);
  const firstColZero = matrix.some((row) => row[0] === 0);
  // Use the first row and column as marker flags.
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      if (matrix[i][j] === 0) {
        matrix[i][0] = 0;
        matrix[0][j] = 0;
      }
    }
  }
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      if (matrix[i][0] === 0 || matrix[0][j] === 0) matrix[i][j] = 0;
    }
  }
  // The flags themselves are cleared last, using the saved booleans.
  if (firstRowZero) for (let j = 0; j < cols; j++) matrix[0][j] = 0;
  if (firstColZero) for (let i = 0; i < rows; i++) matrix[i][0] = 0;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[3, 8, 5], [6, 0, 2], [7, 4, 9]]], expected: [[3, 0, 5], [0, 0, 0], [7, 0, 9]] },
      { name: 'no zeroes', args: [[[1, 2], [3, 4]]], expected: [[1, 2], [3, 4]] },
      { name: 'single zero cell', args: [[[0]]], expected: [[0]] },
      { name: 'single nonzero cell', args: [[[6]]], expected: [[6]] },
      { name: 'zero in the first row', args: [[[1, 0, 3], [4, 5, 6], [7, 8, 9]]], expected: [[0, 0, 0], [4, 0, 6], [7, 0, 9]] },
      { name: 'zero in the first column', args: [[[1, 2, 3], [0, 5, 6], [7, 8, 9]]], expected: [[0, 2, 3], [0, 0, 0], [0, 8, 9]] },
      { name: 'new zeroes must not spread', args: [[[1, 1, 1, 1], [1, 0, 1, 1], [1, 1, 1, 1]]], expected: [[1, 0, 1, 1], [0, 0, 0, 0], [1, 0, 1, 1]] },
      { name: 'wide grid, two zeroes', args: [[[0, 4, 5, 6], [7, 8, 9, 0]]], expected: [[0, 0, 0, 0], [0, 0, 0, 0]] },
      { name: 'negatives', args: [[[-1, -2], [-3, 0], [-5, -6]]], expected: [[-1, 0], [0, 0], [-5, 0]] },
    ],
    hints: [
      'If you zero cells as you find them, the new zeroes trick later cells into wiping more. Record first, wipe afterwards.',
      'Remember which rows and columns need wiping by writing a 0 into the first cell of that row and column.',
      'The first row and column are doing double duty, so save in two booleans whether they held a zero themselves, and handle them last.',
    ],
  },
};

export default problem;
