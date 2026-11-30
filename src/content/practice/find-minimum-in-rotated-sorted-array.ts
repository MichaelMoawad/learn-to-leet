// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'find-minimum-in-rotated-sorted-array',
  source: { leetcode: 153, title: 'Find Minimum in Rotated Sorted Array' },
  title: 'Find Minimum in Rotated Sorted Array',
  difficulty: 'medium',
  category: 'Array',
  pattern: 'Binary search pivot',
  problem: {
    statement: [
      'A list of distinct integers was sorted in increasing order, then rotated: some number of values were moved from the front to the back. For example, `[10, 20, 30, 40, 50]` rotated by two becomes `[30, 40, 50, 10, 20]`. It may also be rotated zero times.',
      'Given the rotated list `nums`, return its smallest value. Your solution must run in O(log n) time.',
    ],
    examples: [
      { input: 'nums = [30, 40, 50, 10, 20]', output: '10' },
      { input: 'nums = [5, 6, 7, 8]', output: '5', note: 'Not rotated at all.' },
    ],
    constraints: ['1 <= nums.length <= 5000', '-5000 <= nums[i] <= 5000', 'All values are distinct.'],
  },
  challenge: {
    entry: { python: 'find_min', typescript: 'findMin' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def find_min(nums: list[int]) -> int:
    # Return the smallest value in the rotated sorted list.
    pass
`,
      typescript: `function findMin(nums: number[]): number {
  // Return the smallest value in the rotated sorted list.
  return 0;
}
`,
    },
    solution: {
      python: `def find_min(nums: list[int]) -> int:
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            # The drop is to the right of mid.
            lo = mid + 1
        else:
            # The minimum is at mid or to its left.
            hi = mid
    return nums[lo]
`,
      typescript: `function findMin(nums: number[]): number {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] > nums[hi]) {
      // The drop is to the right of mid.
      lo = mid + 1;
    } else {
      // The minimum is at mid or to its left.
      hi = mid;
    }
  }
  return nums[lo];
}
`,
    },
    tests: [
      { name: 'worked example', args: [[30, 40, 50, 10, 20]], expected: 10 },
      { name: 'not rotated', args: [[5, 6, 7, 8]], expected: 5 },
      { name: 'single value', args: [[42]], expected: 42 },
      { name: 'two values rotated', args: [[9, 2]], expected: 2 },
      { name: 'rotated by one', args: [[8, 1, 3, 5, 7]], expected: 1 },
      { name: 'rotated to leave only the max in front', args: [[9, -4, -2, 0, 3, 6]], expected: -4 },
      { name: 'negatives only', args: [[-3, -2, -9, -7, -5]], expected: -9 },
    ],
    hints: [
      'A linear scan works, but the sorted structure should let you discard half the list each step.',
      'Compare the middle value to the last value. If the middle is larger, the minimum is strictly to the right of it.',
      'Otherwise the minimum is at the middle or to its left, so keep mid as the right boundary instead of mid - 1.',
    ],
  },
};

export default problem;
