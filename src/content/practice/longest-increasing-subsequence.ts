// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'longest-increasing-subsequence',
  source: { leetcode: 300, title: 'Longest Increasing Subsequence' },
  title: 'Longest Increasing Subsequence',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Tails and binary search',
  problem: {
    statement: [
      'A runner logs her heart rate at the end of each lap and wants the longest run of readings that keep rising, not necessarily on consecutive laps.',
      'Given the list `nums`, return the length of the longest strictly increasing subsequence. A subsequence keeps the original order but may skip elements.',
      'Equal neighbours do not count as increasing.',
    ],
    examples: [
      { input: 'nums = [3, 1, 4, 1, 5, 9, 2, 6]', output: '4', note: 'For example 1, 4, 5, 9.' },
      { input: 'nums = [7, 7, 7]', output: '1', note: 'Equal values are not strictly increasing.' },
    ],
    constraints: ['1 <= nums.length <= 2500', '-10000 <= nums[i] <= 10000'],
  },
  challenge: {
    entry: { python: 'length_of_lis', typescript: 'lengthOfLis' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def length_of_lis(nums: list[int]) -> int:
    # Return the length of the longest strictly increasing subsequence.
    pass
`,
      typescript: `function lengthOfLis(nums: number[]): number {
  // Return the length of the longest strictly increasing subsequence.
  return 0;
}
`,
    },
    solution: {
      python: `def length_of_lis(nums: list[int]) -> int:
    # tails[k] is the smallest possible last value of an increasing run of length k + 1.
    tails: list[int] = []
    for num in nums:
        pos = bisect.bisect_left(tails, num)
        if pos == len(tails):
            tails.append(num)
        else:
            tails[pos] = num
    return len(tails)
`,
      typescript: `function lengthOfLis(nums: number[]): number {
  // tails[k] is the smallest possible last value of an increasing run of length k + 1.
  const tails: number[] = [];
  for (const num of nums) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < num) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = num;
  }
  return tails.length;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[3, 1, 4, 1, 5, 9, 2, 6]], expected: 4 },
      { name: 'all equal', args: [[7, 7, 7]], expected: 1 },
      { name: 'single reading', args: [[5]], expected: 1 },
      { name: 'strictly falling', args: [[9, 7, 4, 2]], expected: 1 },
      { name: 'already rising', args: [[1, 2, 3, 4, 5]], expected: 5 },
      { name: 'big early value is a trap', args: [[10, 1, 2, 11, 3, 4, 5]], expected: 5 },
      { name: 'negatives', args: [[-5, -3, -4, -1, -2]], expected: 3 },
      { name: 'duplicates inside a run', args: [[2, 2, 3, 3, 4, 4]], expected: 3 },
    ],
    hints: [
      'For each position, the best run ending there extends the best run of some earlier, smaller value. That gives an O(n²) solution.',
      'Keep a list where entry k is the smallest value that can end an increasing run of length k + 1. It stays sorted.',
      'For each number, binary search for the first entry that is not smaller than it and overwrite that entry, or append if none. Use the strict version so equal values replace rather than extend.',
    ],
  },
};

export default problem;
