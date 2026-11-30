// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'jump-game',
  source: { leetcode: 55, title: 'Jump Game' },
  title: 'Jump Game',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Greedy farthest reach',
  problem: {
    statement: [
      'A frog stands on the first of a row of lily pads. The number on pad `i` is `nums[i]`, the farthest the frog can leap forward from that pad. It may also leap any shorter distance, down to 1.',
      'Return `true` if the frog can reach the last pad, and `false` if it gets stuck on the way.',
    ],
    examples: [
      { input: 'nums = [3, 0, 0, 2, 1]', output: 'true', note: 'Leap 3 pads to the pad marked 2, then 1 pad to the end.' },
      { input: 'nums = [2, 1, 0, 4]', output: 'false', note: 'Every route ends on the pad marked 0.' },
    ],
    constraints: ['1 <= nums.length <= 10000', '0 <= nums[i] <= 100000'],
  },
  challenge: {
    entry: { python: 'can_jump', typescript: 'canJump' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def can_jump(nums: list[int]) -> bool:
    # Return True if the last pad can be reached from the first.
    return False
`,
      typescript: `function canJump(nums: number[]): boolean {
  // Return true if the last pad can be reached from the first.
  return false;
}
`,
    },
    solution: {
      python: `def can_jump(nums: list[int]) -> bool:
    farthest = 0
    for i, leap in enumerate(nums):
        if i > farthest:
            return False  # a gap the frog cannot cross
        farthest = max(farthest, i + leap)
    return True
`,
      typescript: `function canJump(nums: number[]): boolean {
  let farthest = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > farthest) return false; // a gap the frog cannot cross
    farthest = Math.max(farthest, i + nums[i]);
  }
  return true;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[3, 0, 0, 2, 1]], expected: true },
      { name: 'stuck on a zero', args: [[2, 1, 0, 4]], expected: false },
      { name: 'one pad', args: [[0]], expected: true },
      { name: 'zero at the start', args: [[0, 1]], expected: false },
      { name: 'one step', args: [[1, 0]], expected: true },
      { name: 'long first leap', args: [[4, 0, 0, 0, 0]], expected: true },
      { name: 'later pad reaches further', args: [[2, 5, 0, 0, 0]], expected: true },
      { name: 'zeros block every route', args: [[2, 1, 0, 3]], expected: false },
    ],
    hints: [
      'You do not need to find the route, only to know whether the end is reachable. Track one number as you scan.',
      'Keep the farthest index reachable so far. Update it with i + nums[i] at each pad you can actually stand on.',
      'If the scan reaches an index beyond the farthest reachable one, the frog is stuck there, so return false.',
    ],
  },
};

export default problem;
