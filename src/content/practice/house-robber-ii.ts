// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'house-robber-ii',
  source: { leetcode: 213, title: 'House Robber II' },
  title: 'House Robber II',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Two linear passes',
  problem: {
    statement: [
      'A food truck festival is set up as a ring of stalls around a fountain. `nums[i]` is the cash a street thief could take from stall `i`.',
      'The stalls have linked alarms: hitting two stalls that sit next to each other sets them off. Because the stalls form a ring, the first stall and the last stall are neighbors too.',
      'Return the largest total cash the thief can take without hitting two neighboring stalls.',
    ],
    examples: [
      { input: 'nums = [3, 8, 4, 2]', output: '10', note: 'Take the stalls worth 8 and 2. Taking 3 and 4 gives only 7.' },
      { input: 'nums = [5, 1, 1, 5]', output: '6', note: 'The two 5s are neighbors around the ring, so only one of them can be used.' },
    ],
    constraints: ['1 <= nums.length <= 100', '0 <= nums[i] <= 1000'],
  },
  challenge: {
    entry: { python: 'rob', typescript: 'rob' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def rob(nums: list[int]) -> int:
    # Return the maximum cash with no two neighboring stalls hit, on a ring.
    return 0
`,
      typescript: `function rob(nums: number[]): number {
  // Return the maximum cash with no two neighboring stalls hit, on a ring.
  return 0;
}
`,
    },
    solution: {
      python: `def rob(nums: list[int]) -> int:
    if len(nums) == 1:
        return nums[0]

    def line(stalls: list[int]) -> int:
        take, skip = 0, 0
        for cash in stalls:
            take, skip = skip + cash, max(take, skip)
        return max(take, skip)

    # The first and last stalls cannot both be used, so solve two straight lines.
    return max(line(nums[1:]), line(nums[:-1]))
`,
      typescript: `function rob(nums: number[]): number {
  if (nums.length === 1) return nums[0];

  const line = (stalls: number[]): number => {
    let take = 0;
    let skip = 0;
    for (const cash of stalls) {
      [take, skip] = [skip + cash, Math.max(take, skip)];
    }
    return Math.max(take, skip);
  };

  // The first and last stalls cannot both be used, so solve two straight lines.
  return Math.max(line(nums.slice(1)), line(nums.slice(0, -1)));
}
`,
    },
    tests: [
      { name: 'worked example', args: [[3, 8, 4, 2]], expected: 10 },
      { name: 'both ends tied for best', args: [[5, 1, 1, 5]], expected: 6 },
      { name: 'one stall', args: [[7]], expected: 7 },
      { name: 'two stalls', args: [[2, 9]], expected: 9 },
      { name: 'all zeros', args: [[0, 0]], expected: 0 },
      { name: 'three equal stalls', args: [[3, 3, 3]], expected: 3 },
      { name: 'ring wraps around', args: [[4, 1, 1, 4]], expected: 5 },
      { name: 'longer ring', args: [[6, 2, 2, 7, 1]], expected: 13 },
    ],
    hints: [
      'If the stalls were in a straight line, this would be the classic skip-or-take problem. What breaks when the ends touch?',
      'The first and last stalls are never both used. So the answer is the better of two straight-line problems: one without the first stall, one without the last.',
      'Handle a single stall separately, because removing its first or last stall leaves nothing.',
    ],
  },
};

export default problem;
