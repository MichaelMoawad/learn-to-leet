// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'spiral-matrix',
  source: { leetcode: 54, title: 'Spiral Matrix' },
  title: 'Spiral Matrix',
  difficulty: 'medium',
  category: 'Matrix',
  pattern: 'Shrinking boundaries',
  problem: {
    statement: [
      'A garden is planted as a grid of `m` rows and `n` columns, and `matrix` holds the plant height in each plot. A gardener starts in the top left plot and walks clockwise around the outside edge, then keeps spiralling inward until every plot has been visited once.',
      'Return the heights in the order the gardener sees them.',
    ],
    examples: [
      { input: 'matrix = [[2, 4, 6], [8, 10, 12], [14, 16, 18]]', output: '[2, 4, 6, 12, 18, 16, 14, 8, 10]' },
      { input: 'matrix = [[3, 6], [9, 12], [15, 18]]', output: '[3, 6, 12, 18, 15, 9]' },
    ],
    constraints: ['1 <= m, n <= 10', '-100 <= matrix[i][j] <= 100'],
  },
  challenge: {
    entry: { python: 'spiral_order', typescript: 'spiralOrder' },
    params: [{ name: 'matrix', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def spiral_order(matrix: list[list[int]]) -> list[int]:
    # Return every value in clockwise spiral order.
    return []
`,
      typescript: `function spiralOrder(matrix: number[][]): number[] {
  // Return every value in clockwise spiral order.
  return [];
}
`,
    },
    solution: {
      python: `def spiral_order(matrix: list[list[int]]) -> list[int]:
    result = []
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1
    while top <= bottom and left <= right:
        for j in range(left, right + 1):
            result.append(matrix[top][j])
        for i in range(top + 1, bottom + 1):
            result.append(matrix[i][right])
        # Skip the walk back when only one row or column is left.
        if top < bottom and left < right:
            for j in range(right - 1, left - 1, -1):
                result.append(matrix[bottom][j])
            for i in range(bottom - 1, top, -1):
                result.append(matrix[i][left])
        top += 1
        bottom -= 1
        left += 1
        right -= 1
    return result
`,
      typescript: `function spiralOrder(matrix: number[][]): number[] {
  const result: number[] = [];
  let top = 0;
  let bottom = matrix.length - 1;
  let left = 0;
  let right = matrix[0].length - 1;
  while (top <= bottom && left <= right) {
    for (let j = left; j <= right; j++) result.push(matrix[top][j]);
    for (let i = top + 1; i <= bottom; i++) result.push(matrix[i][right]);
    // Skip the walk back when only one row or column is left.
    if (top < bottom && left < right) {
      for (let j = right - 1; j >= left; j--) result.push(matrix[bottom][j]);
      for (let i = bottom - 1; i > top; i--) result.push(matrix[i][left]);
    }
    top++;
    bottom--;
    left++;
    right--;
  }
  return result;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[2, 4, 6], [8, 10, 12], [14, 16, 18]]], expected: [2, 4, 6, 12, 18, 16, 14, 8, 10] },
      { name: 'tall grid', args: [[[3, 6], [9, 12], [15, 18]]], expected: [3, 6, 12, 18, 15, 9] },
      { name: 'one cell', args: [[[7]]], expected: [7] },
      { name: 'single row', args: [[[1, 2, 3, 4]]], expected: [1, 2, 3, 4] },
      { name: 'single column', args: [[[5], [6], [7]]], expected: [5, 6, 7] },
      { name: 'wide grid, no repeated cells', args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]], expected: [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7] },
      { name: 'four by four', args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]]], expected: [1, 2, 3, 4, 8, 12, 16, 15, 14, 13, 9, 5, 6, 7, 11, 10] },
      { name: 'negatives', args: [[[-1, -2], [-3, -4]]], expected: [-1, -2, -4, -3] },
    ],
    hints: [
      'Walk one ring of the grid at a time: along the top, down the right side, back along the bottom, up the left side.',
      'Track four boundaries (top, bottom, left, right) and move each one inward after its side is done.',
      'On a ring that is a single row or column, the last two sides would walk over cells you already visited. Guard them.',
    ],
  },
};

export default problem;
