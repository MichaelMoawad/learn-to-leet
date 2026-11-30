// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: '3sum',
  source: { leetcode: 15, title: '3Sum' },
  title: '3Sum',
  difficulty: 'medium',
  category: 'Array',
  pattern: 'Sort and two pointers',
  problem: {
    statement: [
      'A treasure map lists the value of each coin in a pile, where negative values are cursed coins that cost you. You want groups of exactly three coins whose values add up to zero.',
      'Given the list `nums`, return every unique triplet `[a, b, c]` taken from three different positions such that `a + b + c = 0`. The answer must not contain duplicate triplets, meaning two triplets with the same values in any order count as one. The order of triplets, and of values inside each triplet, does not matter.',
    ],
    examples: [
      { input: 'nums = [-3, 1, 2, -1, 0, 3]', output: '[[-3, 1, 2], [-3, 0, 3], [-1, 0, 1]]' },
      { input: 'nums = [4, 5, 6]', output: '[]' },
    ],
    constraints: ['3 <= nums.length <= 3000', '-100000 <= nums[i] <= 100000'],
  },
  challenge: {
    entry: { python: 'three_sum', typescript: 'threeSum' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    compare: 'anyOrderNested',
    starter: {
      python: `def three_sum(nums: list[int]) -> list[list[int]]:
    # Return all unique triplets that add up to zero.
    pass
`,
      typescript: `function threeSum(nums: number[]): number[][] {
  // Return all unique triplets that add up to zero.
  return [[0, 0, 0, 0]];
}
`,
    },
    solution: {
      python: `def three_sum(nums: list[int]) -> list[list[int]]:
    nums.sort()
    result = []
    for i in range(len(nums) - 2):
        if nums[i] > 0:
            break
        if i > 0 and nums[i] == nums[i - 1]:
            continue  # skip a repeated first value
        lo, hi = i + 1, len(nums) - 1
        while lo < hi:
            total = nums[i] + nums[lo] + nums[hi]
            if total < 0:
                lo += 1
            elif total > 0:
                hi -= 1
            else:
                result.append([nums[i], nums[lo], nums[hi]])
                lo += 1
                hi -= 1
                while lo < hi and nums[lo] == nums[lo - 1]:
                    lo += 1  # skip repeated second values
    return result
`,
      typescript: `function threeSum(nums: number[]): number[][] {
  nums.sort((a, b) => a - b);
  const result: number[][] = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (nums[i] > 0) break;
    if (i > 0 && nums[i] === nums[i - 1]) continue; // skip a repeated first value
    let lo = i + 1;
    let hi = nums.length - 1;
    while (lo < hi) {
      const total = nums[i] + nums[lo] + nums[hi];
      if (total < 0) lo++;
      else if (total > 0) hi--;
      else {
        result.push([nums[i], nums[lo], nums[hi]]);
        lo++;
        hi--;
        while (lo < hi && nums[lo] === nums[lo - 1]) lo++; // skip repeated second values
      }
    }
  }
  return result;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[-3, 1, 2, -1, 0, 3]], expected: [[-3, 1, 2], [-3, 0, 3], [-1, 0, 1]] },
      { name: 'no triplet', args: [[4, 5, 6]], expected: [] },
      { name: 'all zeros', args: [[0, 0, 0, 0, 0]], expected: [[0, 0, 0]] },
      { name: 'smallest input, valid', args: [[-2, 1, 1]], expected: [[-2, 1, 1]] },
      { name: 'smallest input, invalid', args: [[1, 2, 3]], expected: [] },
      { name: 'duplicates must not repeat triplets', args: [[-2, -2, 0, 0, 2, 2]], expected: [[-2, 0, 2]] },
      { name: 'same value used twice from separate spots', args: [[-4, 2, 2, 2, 5]], expected: [[-4, 2, 2]] },
      { name: 'unsorted with negatives and positives', args: [[5, -7, 2, 1, -1, 6, -6, 0]], expected: [[-7, 1, 6], [-7, 2, 5], [-6, 0, 6], [-6, 1, 5], [-1, 0, 1]] },
    ],
    hints: [
      'Checking every triple is O(n^3). Fix one value and the problem becomes finding a pair that adds up to its negative.',
      'Sort the list. For each first value, walk two pointers inward from both ends of the remaining part, moving by whether the sum is too small or too large.',
      'Skip duplicates in two places: when choosing the first value, and after recording a triplet for the second value. Otherwise you return the same triplet twice.',
    ],
  },
};

export default problem;
