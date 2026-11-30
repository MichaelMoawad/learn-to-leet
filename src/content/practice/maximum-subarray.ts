// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'maximum-subarray',
  source: { leetcode: 53, title: 'Maximum Subarray' },
  title: 'Maximum Subarray',
  difficulty: 'medium',
  category: 'Array',
  pattern: 'Kadane running sum',
  problem: {
    statement: [
      'A food truck records its daily profit or loss over a stretch of days, as a list of integers. Negative numbers are losses.',
      'Given the list `nums`, find the contiguous run of days (at least one day) with the largest total, and return that total.',
    ],
    examples: [
      { input: 'nums = [3, -5, 4, 2, -1, 6, -8]', output: '11', note: 'The run 4, 2, -1, 6 adds up to 11.' },
      { input: 'nums = [-7, -3, -9]', output: '-3', note: 'Every day loses money, so take the least bad single day.' },
    ],
    constraints: ['1 <= nums.length <= 100000', '-10000 <= nums[i] <= 10000'],
  },
  challenge: {
    entry: { python: 'max_sub_array', typescript: 'maxSubArray' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def max_sub_array(nums: list[int]) -> int:
    # Return the largest sum of a non-empty contiguous run.
    pass
`,
      typescript: `function maxSubArray(nums: number[]): number {
  // Return the largest sum of a non-empty contiguous run.
  return 0;
}
`,
    },
    solution: {
      python: `def max_sub_array(nums: list[int]) -> int:
    current = best = nums[0]
    for num in nums[1:]:
        # Either extend the current run or start fresh at this value.
        current = max(num, current + num)
        best = max(best, current)
    return best
`,
      typescript: `function maxSubArray(nums: number[]): number {
  let current = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    // Either extend the current run or start fresh at this value.
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[3, -5, 4, 2, -1, 6, -8]], expected: 11 },
      { name: 'all losses', args: [[-7, -3, -9]], expected: -3 },
      { name: 'single day', args: [[5]], expected: 5 },
      { name: 'single loss', args: [[-4]], expected: -4 },
      { name: 'all gains', args: [[2, 3, 1]], expected: 6 },
      { name: 'dip worth crossing', args: [[6, -2, 5]], expected: 9 },
      { name: 'dip not worth crossing', args: [[6, -9, 5]], expected: 6 },
      { name: 'zeros in the mix', args: [[0, -1, 0]], expected: 0 },
    ],
    hints: [
      'Ask at each position: what is the best sum of a run that ends exactly here?',
      'That value is either the current number alone or the current number added to the best run ending at the previous position.',
      'Keep a separate best-so-far, and start both from the first element so an all-negative list still works.',
    ],
  },
};

export default problem;
