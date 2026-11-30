// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'insert-interval',
  source: { leetcode: 57, title: 'Insert Interval' },
  title: 'Insert Interval',
  difficulty: 'medium',
  category: 'Interval',
  pattern: 'Three phase sweep',
  problem: {
    statement: [
      'A booking calendar stores blocked time ranges as `intervals`, a list of `[start, end]` pairs. The ranges do not overlap and are sorted by start.',
      'A new range `newInterval` arrives. Add it to the calendar, and whenever it overlaps or touches existing ranges, merge them all into one. Two ranges touch when one ends exactly where the other starts.',
      'Return the updated calendar, still sorted by start and with no overlaps.',
    ],
    examples: [
      { input: 'intervals = [[2, 4], [7, 10], [12, 15]], newInterval = [8, 13]', output: '[[2, 4], [7, 15]]', note: 'The new range touches both [7, 10] and [12, 15].' },
      { input: 'intervals = [[1, 2], [5, 6]], newInterval = [3, 4]', output: '[[1, 2], [3, 4], [5, 6]]' },
    ],
    constraints: ['0 <= intervals.length <= 10000', '0 <= start <= end <= 100000', 'intervals is sorted by start and has no overlaps'],
  },
  challenge: {
    entry: { python: 'insert', typescript: 'insert' },
    params: [
      { name: 'intervals', type: 'json' },
      { name: 'newInterval', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def insert(intervals: list[list[int]], new_interval: list[int]) -> list[list[int]]:
    # Return the sorted calendar after adding and merging the new range.
    return []
`,
      typescript: `function insert(intervals: number[][], newInterval: number[]): number[][] {
  // Return the sorted calendar after adding and merging the new range.
  return [];
}
`,
    },
    solution: {
      python: `def insert(intervals: list[list[int]], new_interval: list[int]) -> list[list[int]]:
    result = []
    start, end = new_interval
    i = 0
    # ranges that end before the new one starts
    while i < len(intervals) and intervals[i][1] < start:
        result.append(intervals[i])
        i += 1
    # ranges that overlap or touch: grow the new range to cover them
    while i < len(intervals) and intervals[i][0] <= end:
        start = min(start, intervals[i][0])
        end = max(end, intervals[i][1])
        i += 1
    result.append([start, end])
    # ranges that start after the new one ends
    result.extend(intervals[i:])
    return result
`,
      typescript: `function insert(intervals: number[][], newInterval: number[]): number[][] {
  const result: number[][] = [];
  let [start, end] = newInterval;
  let i = 0;
  // ranges that end before the new one starts
  while (i < intervals.length && intervals[i][1] < start) {
    result.push(intervals[i]);
    i++;
  }
  // ranges that overlap or touch: grow the new range to cover them
  while (i < intervals.length && intervals[i][0] <= end) {
    start = Math.min(start, intervals[i][0]);
    end = Math.max(end, intervals[i][1]);
    i++;
  }
  result.push([start, end]);
  // ranges that start after the new one ends
  while (i < intervals.length) result.push(intervals[i++]);
  return result;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[2, 4], [7, 10], [12, 15]], [8, 13]], expected: [[2, 4], [7, 15]] },
      { name: 'fits in a gap', args: [[[1, 2], [5, 6]], [3, 4]], expected: [[1, 2], [3, 4], [5, 6]] },
      { name: 'empty calendar', args: [[], [5, 7]], expected: [[5, 7]] },
      { name: 'goes before everything', args: [[[4, 6]], [1, 2]], expected: [[1, 2], [4, 6]] },
      { name: 'goes after everything', args: [[[4, 6]], [8, 9]], expected: [[4, 6], [8, 9]] },
      { name: 'touching ends merge', args: [[[1, 3], [6, 8]], [3, 6]], expected: [[1, 8]] },
      { name: 'swallows every range', args: [[[2, 3], [5, 6], [8, 9]], [0, 20]], expected: [[0, 20]] },
      { name: 'sits inside one range', args: [[[1, 10]], [3, 4]], expected: [[1, 10]] },
      { name: 'touches only the left range', args: [[[5, 8]], [2, 5]], expected: [[2, 8]] },
    ],
    hints: [
      'Because the list is already sorted, you can walk it once. Split the walk into ranges before the new one, ranges that collide with it, and ranges after it.',
      'Copy every range that ends before newInterval starts. Then, while a range starts at or before the new end, widen the new range to cover it.',
      'Use <= when testing for a collision so that ranges that merely touch are merged, then append the rest unchanged.',
    ],
  },
};

export default problem;
