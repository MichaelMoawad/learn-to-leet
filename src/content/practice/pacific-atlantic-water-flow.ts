// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: unordered (anyOrder, judged on the set of returned cells).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'pacific-atlantic-water-flow',
  source: { leetcode: 417, title: 'Pacific Atlantic Water Flow' },
  title: 'Pacific Atlantic Water Flow',
  difficulty: 'medium',
  category: 'Graph',
  pattern: 'Reverse flood fill',
  problem: {
    statement: [
      'A rectangular island is described by a grid `heights`, where `heights[r][c]` is the ground height of the cell in row `r` and column `c`. The top and left edges of the grid touch the Pacific ocean. The bottom and right edges touch the Atlantic ocean.',
      'Rain that lands on a cell flows to any of the four side-neighbors whose height is the same or lower. A cell next to an ocean edge can flow straight into that ocean.',
      'Return every cell `[r, c]` from which rain can reach both oceans. The cells may be returned in any order.',
    ],
    examples: [
      { input: 'heights = [[4, 4, 6], [4, 2, 5], [7, 3, 3]]', output: '[[0, 2], [2, 0]]', note: 'Both corner cells touch two edges, one of each ocean.' },
      { input: 'heights = [[1, 2], [4, 3]]', output: '[[0, 1], [1, 0], [1, 1]]' },
    ],
    constraints: ['1 <= rows, cols <= 100', '0 <= heights[r][c] <= 100000'],
  },
  challenge: {
    entry: { python: 'pacific_atlantic', typescript: 'pacificAtlantic' },
    params: [{ name: 'heights', type: 'json' }],
    returns: 'json',
    compare: 'anyOrder',
    starter: {
      python: `def pacific_atlantic(heights: list[list[int]]) -> list[list[int]]:
    # Return every [row, col] whose rain can reach both oceans.
    return []
`,
      typescript: `function pacificAtlantic(heights: number[][]): number[][] {
  // Return every [row, col] whose rain can reach both oceans.
  return [];
}
`,
    },
    solution: {
      python: `def pacific_atlantic(heights: list[list[int]]) -> list[list[int]]:
    rows, cols = len(heights), len(heights[0])

    def climb(starts: list[tuple[int, int]]) -> set[tuple[int, int]]:
        # walk uphill from the ocean edge: cells that can drain into it
        seen = set(starts)
        stack = list(starts)
        while stack:
            r, c = stack.pop()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if (0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen
                        and heights[nr][nc] >= heights[r][c]):
                    seen.add((nr, nc))
                    stack.append((nr, nc))
        return seen

    pacific = [(r, 0) for r in range(rows)] + [(0, c) for c in range(1, cols)]
    atlantic = [(r, cols - 1) for r in range(rows)] + [(rows - 1, c) for c in range(cols - 1)]
    both = climb(pacific) & climb(atlantic)
    return [[r, c] for r, c in both]
`,
      typescript: `function pacificAtlantic(heights: number[][]): number[][] {
  const rows = heights.length;
  const cols = heights[0].length;

  const climb = (starts: number[][]): Set<number> => {
    // walk uphill from the ocean edge: cells that can drain into it
    const seen = new Set<number>(starts.map(([r, c]) => r * cols + c));
    const stack = [...starts];
    while (stack.length > 0) {
      const [r, c] = stack.pop()!;
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
        if (seen.has(nr * cols + nc) || heights[nr][nc] < heights[r][c]) continue;
        seen.add(nr * cols + nc);
        stack.push([nr, nc]);
      }
    }
    return seen;
  };

  const pacific: number[][] = [];
  const atlantic: number[][] = [];
  for (let r = 0; r < rows; r++) {
    pacific.push([r, 0]);
    atlantic.push([r, cols - 1]);
  }
  for (let c = 0; c < cols; c++) {
    pacific.push([0, c]);
    atlantic.push([rows - 1, c]);
  }
  const fromPacific = climb(pacific);
  const fromAtlantic = climb(atlantic);

  const result: number[][] = [];
  for (const key of fromPacific) {
    if (fromAtlantic.has(key)) result.push([Math.floor(key / cols), key % cols]);
  }
  return result;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[4, 4, 6], [4, 2, 5], [7, 3, 3]]], expected: [[0, 2], [2, 0]] },
      { name: 'small grid', args: [[[1, 2], [4, 3]]], expected: [[0, 1], [1, 0], [1, 1]] },
      { name: 'single cell', args: [[[7]]], expected: [[0, 0]] },
      { name: 'single row', args: [[[5, 5, 5, 5]]], expected: [[0, 0], [0, 1], [0, 2], [0, 3]] },
      { name: 'single column', args: [[[8], [6], [9]]], expected: [[0, 0], [1, 0], [2, 0]] },
      { name: 'flat island', args: [[[3, 3, 3], [3, 3, 3], [3, 3, 3]]], expected: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]] },
      { name: 'a pit in the middle', args: [[[9, 8, 7], [8, 1, 6], [7, 6, 5]]], expected: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]] },
      { name: 'low corners are not enough', args: [[[1, 9, 1], [9, 9, 9], [1, 9, 1]]], expected: [[0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1]] },
    ],
    hints: [
      'Checking every cell with its own search repeats a lot of work. Think about reversing the direction of the flow.',
      'Start from the Pacific edges and move to neighbors that are equal or higher, marking everything that can drain into the Pacific. Do the same from the Atlantic edges.',
      'The answer is the set of cells marked by both searches. Remember that a corner belongs to the edges of both oceans.',
    ],
  },
};

export default problem;
