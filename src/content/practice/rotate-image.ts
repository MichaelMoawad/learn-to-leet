// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: inPlace (the mutated matrix is judged).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'rotate-image',
  source: { leetcode: 48, title: 'Rotate Image' },
  title: 'Rotate Image',
  difficulty: 'medium',
  category: 'Matrix',
  pattern: 'Transpose and reverse',
  problem: {
    statement: [
      'A square photo is stored as an `n` by `n` grid of pixel values called `matrix`. Turn it a quarter turn clockwise.',
      'Change `matrix` itself, without building a second grid. Your function returns nothing; the tests read `matrix` after it finishes.',
    ],
    examples: [
      { input: 'matrix = [[2, 4, 6], [8, 10, 12], [14, 16, 18]]', output: '[[14, 8, 2], [16, 10, 4], [18, 12, 6]]', note: 'The left column, read from the bottom up, becomes the top row.' },
      { input: 'matrix = [[1, 2], [3, 4]]', output: '[[3, 1], [4, 2]]' },
    ],
    constraints: ['n == matrix.length == matrix[i].length', '1 <= n <= 20', '-1000 <= matrix[i][j] <= 1000'],
  },
  challenge: {
    entry: { python: 'rotate', typescript: 'rotate' },
    params: [{ name: 'matrix', type: 'json' }],
    returns: 'json',
    inPlace: 0,
    starter: {
      python: `def rotate(matrix: list[list[int]]) -> None:
    # Turn matrix a quarter turn clockwise, changing it in place.
    pass
`,
      typescript: `function rotate(matrix: number[][]): void {
  // Turn matrix a quarter turn clockwise, changing it in place.
}
`,
    },
    solution: {
      python: `def rotate(matrix: list[list[int]]) -> None:
    n = len(matrix)
    # Swap across the main diagonal, then mirror each row.
    for i in range(n):
        for j in range(i + 1, n):
            matrix[i][j], matrix[j][i] = matrix[j][i], matrix[i][j]
    for row in matrix:
        row.reverse()
`,
      typescript: `function rotate(matrix: number[][]): void {
  const n = matrix.length;
  // Swap across the main diagonal, then mirror each row.
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      [matrix[i][j], matrix[j][i]] = [matrix[j][i], matrix[i][j]];
    }
  }
  for (const row of matrix) row.reverse();
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[2, 4, 6], [8, 10, 12], [14, 16, 18]]], expected: [[14, 8, 2], [16, 10, 4], [18, 12, 6]] },
      { name: 'two by two', args: [[[1, 2], [3, 4]]], expected: [[3, 1], [4, 2]] },
      { name: 'one pixel', args: [[[5]]], expected: [[5]] },
      {
        name: 'four by four',
        args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]]],
        expected: [[13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3], [16, 12, 8, 4]],
      },
      { name: 'clockwise, not counterclockwise', args: [[[0, 1, 0], [0, 0, 0], [0, 0, 0]]], expected: [[0, 0, 0], [0, 0, 1], [0, 0, 0]] },
      { name: 'negatives and repeats', args: [[[-1, -1, 3], [7, 0, -5], [2, 2, 2]]], expected: [[2, 7, -1], [2, 0, -1], [2, -5, 3]] },
    ],
    hints: [
      'Track one pixel: the value at row `i`, column `j` ends up at row `j`, column `n - 1 - i`.',
      'Two simple moves combine into the turn: flip the grid across its main diagonal, then reverse each row.',
      'Returning a new grid does not count. Write the values back into `matrix`.',
    ],
  },
};

export default problem;
