// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'longest-consecutive-sequence',
  source: { leetcode: 128, title: 'Longest Consecutive Sequence' },
  title: 'Longest Consecutive Sequence',
  difficulty: 'medium',
  category: 'Graph',
  pattern: 'Hash set run starts',
  problem: {
    statement: [
      'A librarian has a stack of loose index cards, each with a whole number written on it. Some numbers repeat and the stack is in no order.',
      'Return the length of the longest run of numbers that go up by exactly one each step, such as 5, 6, 7, 8. The run does not need to appear in order in the stack, and repeated numbers count once.',
      'Your solution should take O(n) time. If the stack is empty, return 0.',
    ],
    examples: [
      { input: 'nums = [40, 42, 41, 100, 43]', output: '4', note: 'The run 40, 41, 42, 43 has length 4.' },
      { input: 'nums = [5, 5, 5]', output: '1', note: 'Repeats count once.' },
    ],
    constraints: ['0 <= nums.length <= 100000', '-1000000000 <= nums[i] <= 1000000000'],
  },
  challenge: {
    entry: { python: 'longest_consecutive', typescript: 'longestConsecutive' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def longest_consecutive(nums: list[int]) -> int:
    # Return the length of the longest run of consecutive integers.
    return 0
`,
      typescript: `function longestConsecutive(nums: number[]): number {
  // Return the length of the longest run of consecutive integers.
  return 0;
}
`,
    },
    solution: {
      python: `def longest_consecutive(nums: list[int]) -> int:
    present = set(nums)
    best = 0
    for num in present:
        if num - 1 in present:
            continue  # not the start of a run
        length = 1
        while num + length in present:
            length += 1
        best = max(best, length)
    return best
`,
      typescript: `function longestConsecutive(nums: number[]): number {
  const present = new Set<number>(nums);
  let best = 0;
  for (const num of present) {
    if (present.has(num - 1)) continue; // not the start of a run
    let length = 1;
    while (present.has(num + length)) length++;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[40, 42, 41, 100, 43]], expected: 4 },
      { name: 'only repeats', args: [[5, 5, 5]], expected: 1 },
      { name: 'empty stack', args: [[]], expected: 0 },
      { name: 'one card', args: [[7]], expected: 1 },
      { name: 'repeat inside a run', args: [[1, 2, 0, 1]], expected: 3 },
      { name: 'negatives', args: [[-3, -2, -1, 5, 6]], expected: 3 },
      { name: 'nothing connects', args: [[10, 30, 20]], expected: 1 },
      { name: 'two runs, the longer wins', args: [[9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6]], expected: 7 },
    ],
    hints: [
      'Sorting gives O(n log n). To reach O(n), think about how to check whether a number is present in constant time.',
      'Put all numbers in a set. A number starts a run only if number - 1 is not in the set.',
      'From each run start, count upward while the next number is in the set. Each number is visited at most twice overall.',
    ],
  },
};

export default problem;
