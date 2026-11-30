// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'maximum-product-subarray',
  source: { leetcode: 152, title: 'Maximum Product Subarray' },
  title: 'Maximum Product Subarray',
  difficulty: 'medium',
  category: 'Array',
  pattern: 'Track max and min',
  problem: {
    statement: [
      'A lab logs the growth factor of a culture for each hour, as a list of integers. A factor can be negative or zero if a sample failed.',
      'Given the list `nums`, find the contiguous stretch of hours (at least one hour) whose factors multiply to the largest value, and return that product. The answer fits in a 32-bit integer.',
    ],
    examples: [
      { input: 'nums = [3, -1, 4, 2]', output: '8', note: 'The stretch 4, 2 multiplies to 8.' },
      { input: 'nums = [-2, 5, -3]', output: '30', note: 'Two negatives cancel when you take the whole list.' },
    ],
    constraints: ['1 <= nums.length <= 20000', '-10 <= nums[i] <= 10'],
  },
  challenge: {
    entry: { python: 'max_product', typescript: 'maxProduct' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def max_product(nums: list[int]) -> int:
    # Return the largest product of a non-empty contiguous stretch.
    pass
`,
      typescript: `function maxProduct(nums: number[]): number {
  // Return the largest product of a non-empty contiguous stretch.
  return 0;
}
`,
    },
    solution: {
      python: `def max_product(nums: list[int]) -> int:
    best = hi = lo = nums[0]
    for num in nums[1:]:
        # A negative number swaps which running product is largest.
        candidates = (num, hi * num, lo * num)
        hi = max(candidates)
        lo = min(candidates)
        best = max(best, hi)
    return best
`,
      typescript: `function maxProduct(nums: number[]): number {
  let best = nums[0];
  let hi = nums[0];
  let lo = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const num = nums[i];
    // A negative number swaps which running product is largest.
    const candidates = [num, hi * num, lo * num];
    hi = Math.max(...candidates);
    lo = Math.min(...candidates);
    best = Math.max(best, hi);
  }
  return best;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[3, -1, 4, 2]], expected: 8 },
      { name: 'two negatives cancel', args: [[-2, 5, -3]], expected: 30 },
      { name: 'single value', args: [[-6]], expected: -6 },
      { name: 'zero splits the list', args: [[2, 0, 3, 4]], expected: 12 },
      { name: 'only zero and a negative', args: [[-3, 0]], expected: 0 },
      { name: 'negative at the start is the trap', args: [[-1, 2, 3, -2, 4]], expected: 48 },
      { name: 'all negative pair', args: [[-4, -5]], expected: 20 },
      { name: 'ones and a loss', args: [[1, -1, 1]], expected: 1 },
    ],
    hints: [
      'The max-subarray trick of keeping one running best is not enough here, because a negative number can flip a very small product into a very large one.',
      'Track both the largest and the smallest product of a stretch ending at the current index.',
      'At each number, the new max and min come from three candidates: the number alone, max times number, min times number. Zero resets things naturally.',
    ],
  },
};

export default problem;
