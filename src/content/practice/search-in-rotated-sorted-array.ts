// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'search-in-rotated-sorted-array',
  source: { leetcode: 33, title: 'Search in Rotated Sorted Array' },
  title: 'Search in Rotated Sorted Array',
  difficulty: 'medium',
  category: 'Array',
  pattern: 'Binary search halves',
  problem: {
    statement: [
      'A bus company sorted its route numbers in increasing order, then the printed list was rotated so it starts partway through. All route numbers are distinct. For example, `[12, 15, 18, 3, 6, 9]` is the sorted list `[3, 6, 9, 12, 15, 18]` shifted left by three.',
      'Given the rotated list `nums` and a `target`, return the index of `target`, or `-1` if it is not there. Your solution must run in O(log n) time.',
    ],
    examples: [
      { input: 'nums = [12, 15, 18, 3, 6, 9], target = 6', output: '4' },
      { input: 'nums = [12, 15, 18, 3, 6, 9], target = 10', output: '-1' },
    ],
    constraints: ['1 <= nums.length <= 5000', '-10000 <= nums[i], target <= 10000', 'All values in nums are distinct.'],
  },
  challenge: {
    entry: { python: 'search', typescript: 'search' },
    params: [
      { name: 'nums', type: 'json' },
      { name: 'target', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def search(nums: list[int], target: int) -> int:
    # Return the index of target, or -1 if it is missing.
    pass
`,
      typescript: `function search(nums: number[], target: number): number {
  // Return the index of target, or -1 if it is missing.
  return -2;
}
`,
    },
    solution: {
      python: `def search(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:
            # Left half is sorted.
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:
            # Right half is sorted.
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
`,
      typescript: `function search(nums: number[], target: number): number {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {
      // Left half is sorted.
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {
      // Right half is sorted.
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[12, 15, 18, 3, 6, 9], 6], expected: 4 },
      { name: 'target missing', args: [[12, 15, 18, 3, 6, 9], 10], expected: -1 },
      { name: 'single value found', args: [[7], 7], expected: 0 },
      { name: 'single value missing', args: [[7], 3], expected: -1 },
      { name: 'not rotated', args: [[2, 4, 6, 8, 10], 8], expected: 3 },
      { name: 'target in the front block', args: [[40, 50, 60, 10, 20, 30], 50], expected: 1 },
      { name: 'target is the pivot value', args: [[40, 50, 60, 10, 20, 30], 10], expected: 3 },
      { name: 'two values, target second', args: [[5, 1], 1], expected: 1 },
      { name: 'target is last element', args: [[40, 50, 60, 10, 20, 30], 30], expected: 5 },
    ],
    hints: [
      'Plain binary search fails because the whole list is not sorted. But at every step, at least one half around the middle is.',
      'Work out which half is sorted by comparing nums[lo] with nums[mid]. Then check whether target lies inside that sorted half.',
      'Use inclusive comparisons on the sorted side, for example nums[lo] <= target < nums[mid]. Off-by-one errors here lose the first element.',
    ],
  },
};

export default problem;
