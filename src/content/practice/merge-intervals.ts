// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'merge-intervals',
  source: { leetcode: 56, title: 'Merge Intervals' },
  title: 'Merge Intervals',
  difficulty: 'medium',
  category: 'Interval',
  pattern: 'Sort then sweep',
  problem: {
    statement: [
      'A festival lists the time slots when each stage is booked, as pairs `[start, end]` in the list `intervals`. The pairs come in no particular order, and some of them overlap.',
      'Combine every group of overlapping slots into one slot that covers all of them, and return the combined slots sorted by start. Two slots that share only an endpoint, like `[1, 3]` and `[3, 5]`, count as overlapping.',
    ],
    examples: [
      { input: 'intervals = [[6, 9], [1, 4], [3, 5]]', output: '[[1, 5], [6, 9]]', note: '[1, 4] and [3, 5] overlap and become [1, 5].' },
      { input: 'intervals = [[2, 3], [3, 7]]', output: '[[2, 7]]' },
    ],
    constraints: ['1 <= intervals.length <= 10000', 'intervals[i].length == 2', '0 <= start <= end <= 100000'],
  },
  challenge: {
    entry: { python: 'merge', typescript: 'merge' },
    params: [{ name: 'intervals', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def merge(intervals: list[list[int]]) -> list[list[int]]:
    # Return the merged slots, sorted by start.
    return []
`,
      typescript: `function merge(intervals: number[][]): number[][] {
  // Return the merged slots, sorted by start.
  return [];
}
`,
    },
    solution: {
      python: `def merge(intervals: list[list[int]]) -> list[list[int]]:
    merged = []
    for start, end in sorted(intervals):
        # Overlaps the last merged slot: stretch it. Otherwise start a new one.
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged
`,
      typescript: `function merge(intervals: number[][]): number[][] {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: number[][] = [];
  for (const [start, end] of sorted) {
    // Overlaps the last merged slot: stretch it. Otherwise start a new one.
    if (merged.length > 0 && start <= merged[merged.length - 1][1]) {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], end);
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[6, 9], [1, 4], [3, 5]]], expected: [[1, 5], [6, 9]] },
      { name: 'touching endpoints', args: [[[2, 3], [3, 7]]], expected: [[2, 7]] },
      { name: 'one slot', args: [[[4, 8]]], expected: [[4, 8]] },
      { name: 'no overlaps', args: [[[10, 12], [1, 2], [5, 6]]], expected: [[1, 2], [5, 6], [10, 12]] },
      { name: 'one slot inside another', args: [[[1, 10], [3, 4], [5, 6]]], expected: [[1, 10]] },
      { name: 'unsorted chain', args: [[[8, 10], [1, 3], [2, 6], [15, 18], [9, 12]]], expected: [[1, 6], [8, 12], [15, 18]] },
      { name: 'end must keep the maximum', args: [[[0, 20], [2, 5], [21, 22]]], expected: [[0, 20], [21, 22]] },
      { name: 'zero length slots', args: [[[5, 5], [5, 5], [0, 0]]], expected: [[0, 0], [5, 5]] },
    ],
    hints: [
      'If the slots are sorted by start, any slot that overlaps the current group must come right after it.',
      'Keep the merged list. For each slot, compare its start with the end of the last merged slot: merge or append.',
      'When merging, the new end is the larger of the two ends. A later slot can sit entirely inside the previous one.',
    ],
  },
};

export default problem;
