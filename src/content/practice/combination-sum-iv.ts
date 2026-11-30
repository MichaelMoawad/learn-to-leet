// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'combination-sum-iv',
  source: { leetcode: 377, title: 'Combination Sum IV' },
  title: 'Combination Sum IV',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Ordered counting DP',
  problem: {
    statement: [
      'A game lets a character jump forward by any of a fixed set of distances, and you want to count how many different jump sequences land exactly on a target square.',
      'Given a list `nums` of distinct positive integers and an integer `target`, return the number of sequences of values from `nums` (reuse allowed) that add up to `target`.',
      'Order matters: `2, 3` and `3, 2` count as two different sequences. The answer always fits in a 32-bit integer.',
    ],
    examples: [
      { input: 'nums = [2, 3], target = 5', output: '2', note: '2 + 3 and 3 + 2.' },
      { input: 'nums = [1, 2], target = 4', output: '5', note: '1+1+1+1, 1+1+2, 1+2+1, 2+1+1, 2+2.' },
    ],
    constraints: ['1 <= nums.length <= 200', '1 <= nums[i] <= 1000', 'All values in nums are distinct.', '1 <= target <= 1000'],
  },
  challenge: {
    entry: { python: 'combination_sum4', typescript: 'combinationSum4' },
    params: [
      { name: 'nums', type: 'json' },
      { name: 'target', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def combination_sum4(nums: list[int], target: int) -> int:
    # Return how many ordered sequences of nums sum to target.
    pass
`,
      typescript: `function combinationSum4(nums: number[], target: number): number {
  // Return how many ordered sequences of nums sum to target.
  return -1;
}
`,
    },
    solution: {
      python: `def combination_sum4(nums: list[int], target: int) -> int:
    ways = [1] + [0] * target
    # Totals in the outer loop, values in the inner loop, so every order is counted.
    for total in range(1, target + 1):
        for num in nums:
            if num <= total:
                ways[total] += ways[total - num]
    return ways[target]
`,
      typescript: `function combinationSum4(nums: number[], target: number): number {
  const ways: number[] = new Array(target + 1).fill(0);
  ways[0] = 1;
  // Totals in the outer loop, values in the inner loop, so every order is counted.
  for (let total = 1; total <= target; total++) {
    for (const num of nums) {
      if (num <= total) ways[total] += ways[total - num];
    }
  }
  return ways[target];
}
`,
    },
    tests: [
      { name: 'worked example', args: [[2, 3], 5], expected: 2 },
      { name: 'order matters', args: [[1, 2], 4], expected: 5 },
      { name: 'value too big', args: [[5], 3], expected: 0 },
      { name: 'one way only', args: [[1], 6], expected: 1 },
      { name: 'two values, mirrored', args: [[4, 5], 9], expected: 2 },
      { name: 'three values', args: [[1, 2, 3], 5], expected: 13 },
      { name: 'skips some totals', args: [[3, 5, 7], 10], expected: 3 },
      { name: 'larger target', args: [[1, 2, 3], 10], expected: 274 },
    ],
    hints: [
      'Define ways[t] as the number of sequences that sum to t. The last value in a sequence can be any number that fits.',
      'So ways[t] is the sum of ways[t - num] over every num that is at most t, with ways[0] = 1.',
      'The order of your loops decides whether you count sequences or combinations. Loop over totals on the outside to count every order.',
    ],
  },
};

export default problem;
