// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'house-robber',
  source: { leetcode: 198, title: 'House Robber' },
  title: 'House Robber',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Take or skip DP',
  problem: {
    statement: [
      'A street food festival has a row of stalls, and you can collect the leftover tips from any of them, but the tip jars of two neighbouring stalls are linked to one alarm, so you can never collect from two stalls next to each other.',
      'Given a list `nums` where `nums[i]` is the amount in stall `i`, return the largest total you can collect without taking from two adjacent stalls.',
    ],
    examples: [
      { input: 'nums = [6, 2, 9, 4]', output: '15', note: '6 + 9.' },
      { input: 'nums = [3, 10, 3]', output: '10', note: 'Taking only the middle beats taking both ends.' },
    ],
    constraints: ['1 <= nums.length <= 100', '0 <= nums[i] <= 400'],
  },
  challenge: {
    entry: { python: 'rob', typescript: 'rob' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def rob(nums: list[int]) -> int:
    # Return the most you can collect without taking two adjacent items.
    pass
`,
      typescript: `function rob(nums: number[]): number {
  // Return the most you can collect without taking two adjacent items.
  return -1;
}
`,
    },
    solution: {
      python: `def rob(nums: list[int]) -> int:
    # take is the best total that may use the previous stall; skip is the best that does not.
    prev, best = 0, 0
    for num in nums:
        prev, best = best, max(best, prev + num)
    return best
`,
      typescript: `function rob(nums: number[]): number {
  // best is the answer so far; prev is the answer one stall earlier.
  let prev = 0;
  let best = 0;
  for (const num of nums) {
    const next = Math.max(best, prev + num);
    prev = best;
    best = next;
  }
  return best;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[6, 2, 9, 4]], expected: 15 },
      { name: 'middle beats the ends', args: [[3, 10, 3]], expected: 10 },
      { name: 'single stall', args: [[7]], expected: 7 },
      { name: 'two stalls', args: [[2, 9]], expected: 9 },
      { name: 'all zeros', args: [[0, 0]], expected: 0 },
      { name: 'skipping two in a row is best', args: [[5, 1, 1, 5]], expected: 10 },
      { name: 'longer street', args: [[4, 1, 2, 7, 5, 3, 1]], expected: 14 },
    ],
    hints: [
      'At each stall you either take it, adding to the best total from two stalls back, or skip it and keep the best total so far.',
      'That means best[i] = max(best[i - 1], best[i - 2] + nums[i]). You only ever need the last two values.',
      'Skipping two stalls in a row can be right, so do not assume you must alternate.',
    ],
  },
};

export default problem;
