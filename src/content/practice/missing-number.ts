// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'missing-number',
  source: { leetcode: 268, title: 'Missing Number' },
  title: 'Missing Number',
  difficulty: 'easy',
  category: 'Binary',
  pattern: 'XOR or sum formula',
  problem: {
    statement: [
      'A turnstile logged badge numbers from `0` up to `n`, but one badge never scanned in, and the log holds every other number exactly once in no particular order.',
      'Given the list `nums` of length `n`, return the one number in the range `0` to `n` that is missing.',
      'Aim for linear time and constant extra space.',
    ],
    examples: [
      { input: 'nums = [3, 0, 1, 4]', output: '2', note: 'The range is 0 to 4, and 2 is absent.' },
      { input: 'nums = [1, 0]', output: '2', note: 'The missing number can be n itself.' },
    ],
    constraints: ['1 <= nums.length <= 10000', '0 <= nums[i] <= nums.length', 'All values in nums are distinct.'],
  },
  challenge: {
    entry: { python: 'missing_number', typescript: 'missingNumber' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def missing_number(nums: list[int]) -> int:
    # Return the one number in 0..len(nums) that is not in nums.
    pass
`,
      typescript: `function missingNumber(nums: number[]): number {
  // Return the one number in 0..nums.length that is not in nums.
  return -1;
}
`,
    },
    solution: {
      python: `def missing_number(nums: list[int]) -> int:
    # XOR of every index and value cancels all pairs, leaving the missing one.
    result = len(nums)
    for i, num in enumerate(nums):
        result ^= i ^ num
    return result
`,
      typescript: `function missingNumber(nums: number[]): number {
  // XOR of every index and value cancels all pairs, leaving the missing one.
  let result = nums.length;
  for (let i = 0; i < nums.length; i++) {
    result ^= i ^ nums[i];
  }
  return result;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[3, 0, 1, 4]], expected: 2 },
      { name: 'missing is n', args: [[1, 0]], expected: 2 },
      { name: 'single zero', args: [[0]], expected: 1 },
      { name: 'single one', args: [[1]], expected: 0 },
      { name: 'zero is missing', args: [[2, 1, 3]], expected: 0 },
      { name: 'unsorted, missing near the end', args: [[5, 2, 0, 1, 3]], expected: 4 },
      { name: 'longer list', args: [[0, 1, 2, 3, 4, 6, 5, 8]], expected: 7 },
    ],
    hints: [
      'The full range 0 to n adds up to a number you can compute directly. How does the actual sum differ?',
      'The subtraction approach works, but XOR avoids any chance of a large sum. A value XORed with itself is zero.',
      'Start your XOR with n, since the indices only reach n - 1.',
    ],
  },
};

export default problem;
