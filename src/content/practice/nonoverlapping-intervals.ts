// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'nonoverlapping-intervals',
  source: { leetcode: 435, title: 'Non-overlapping Intervals' },
  title: 'Non-overlapping Intervals',
  difficulty: 'medium',
  category: 'Interval',
  pattern: 'Greedy by end time',
  problem: {
    statement: [
      'A food truck wants to book as many pop-up events as possible. Each event is a pair `[start, end]` in the list `events`, and the truck can only be at one event at a time. Two events that merely touch, like `[2, 5]` and `[5, 8]`, do not clash.',
      'Return the smallest number of events you must cancel so that none of the remaining events overlap.',
    ],
    examples: [
      { input: 'events = [[1, 4], [3, 6], [5, 8]]', output: '1', note: 'Cancel [3, 6] and the other two fit together.' },
      { input: 'events = [[2, 5], [2, 5], [2, 5]]', output: '2' },
    ],
    constraints: ['1 <= events.length <= 100000', 'events[i].length == 2', '-50000 <= start < end <= 50000'],
  },
  challenge: {
    entry: { python: 'erase_overlap_intervals', typescript: 'eraseOverlapIntervals' },
    params: [{ name: 'events', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def erase_overlap_intervals(events: list[list[int]]) -> int:
    # Return the fewest events to cancel so the rest do not overlap.
    return 0
`,
      typescript: `function eraseOverlapIntervals(events: number[][]): number {
  // Return the fewest events to cancel so the rest do not overlap.
  return 0;
}
`,
    },
    solution: {
      python: `def erase_overlap_intervals(events: list[list[int]]) -> int:
    # Keep the event that ends earliest, since it leaves the most room.
    removed = 0
    last_end = float('-inf')
    for start, end in sorted(events, key=lambda e: e[1]):
        if start >= last_end:
            last_end = end
        else:
            removed += 1
    return removed
`,
      typescript: `function eraseOverlapIntervals(events: number[][]): number {
  // Keep the event that ends earliest, since it leaves the most room.
  const sorted = [...events].sort((a, b) => a[1] - b[1]);
  let removed = 0;
  let lastEnd = -Infinity;
  for (const [start, end] of sorted) {
    if (start >= lastEnd) lastEnd = end;
    else removed++;
  }
  return removed;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[1, 4], [3, 6], [5, 8]]], expected: 1 },
      { name: 'identical events', args: [[[2, 5], [2, 5], [2, 5]]], expected: 2 },
      { name: 'one event', args: [[[0, 1]]], expected: 0 },
      { name: 'touching is fine', args: [[[1, 2], [2, 3], [3, 4]]], expected: 0 },
      { name: 'one long event blocks many', args: [[[0, 100], [1, 2], [3, 4], [5, 6]]], expected: 1 },
      { name: 'sorting by start fails', args: [[[1, 10], [2, 3], [4, 5], [6, 7]]], expected: 1 },
      { name: 'negative times', args: [[[-8, -3], [-5, -1], [-2, 2], [1, 4]]], expected: 2 },
      { name: 'unsorted input', args: [[[7, 9], [1, 3], [2, 4], [8, 10]]], expected: 2 },
    ],
    hints: [
      'Cancelling the fewest is the same as keeping the most. Think about which event to keep when two clash.',
      'Sort by end time and always keep the event that finishes first, because it leaves the most room for the rest.',
      'An event fits if its start is at least the end of the last kept event. Equal is allowed.',
    ],
  },
};

export default problem;
