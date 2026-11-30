// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'product-of-array-except-self',
  source: { leetcode: 238, title: 'Product of Array Except Self' },
  title: 'Product of Array Except Self',
  difficulty: 'medium',
  category: 'Array',
  pattern: 'Prefix and suffix products',
  problem: {
    statement: [
      'A bakery tracks how many trays each oven produced. For every oven, the manager wants to know the combined output multiplier of all the other ovens, found by multiplying their tray counts together.',
      'Given the list `nums`, return a list `answer` where `answer[i]` is the product of every value in `nums` except `nums[i]`.',
      'Do it in O(n) time without using division. The product of any prefix or suffix fits in a 32-bit integer.',
    ],
    examples: [
      { input: 'nums = [2, 5, 3]', output: '[15, 6, 10]' },
      { input: 'nums = [4, 0, 2]', output: '[0, 8, 0]', note: 'Only the zero position gets a nonzero answer.' },
    ],
    constraints: ['2 <= nums.length <= 100000', '-30 <= nums[i] <= 30'],
  },
  challenge: {
    entry: { python: 'product_except_self', typescript: 'productExceptSelf' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def product_except_self(nums: list[int]) -> list[int]:
    # Return a list where each spot is the product of all the other values.
    pass
`,
      typescript: `function productExceptSelf(nums: number[]): number[] {
  // Return a list where each spot is the product of all the other values.
  return [];
}
`,
    },
    solution: {
      python: `def product_except_self(nums: list[int]) -> list[int]:
    n = len(nums)
    answer = [1] * n
    # answer[i] starts as the product of everything left of i.
    prefix = 1
    for i in range(n):
        answer[i] = prefix
        prefix *= nums[i]
    # Then multiply in the product of everything right of i.
    suffix = 1
    for i in range(n - 1, -1, -1):
        answer[i] *= suffix
        suffix *= nums[i]
    return answer
`,
      typescript: `function productExceptSelf(nums: number[]): number[] {
  const n = nums.length;
  const answer: number[] = new Array(n).fill(1);
  // answer[i] starts as the product of everything left of i.
  let prefix = 1;
  for (let i = 0; i < n; i++) {
    answer[i] = prefix;
    prefix *= nums[i];
  }
  // Then multiply in the product of everything right of i.
  let suffix = 1;
  for (let i = n - 1; i >= 0; i--) {
    answer[i] *= suffix;
    suffix *= nums[i];
  }
  return answer;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[2, 5, 3]], expected: [15, 6, 10] },
      { name: 'one zero', args: [[4, 0, 2]], expected: [0, 8, 0] },
      { name: 'smallest input', args: [[6, 7]], expected: [7, 6] },
      { name: 'two zeros', args: [[0, 3, 0, 5]], expected: [0, 0, 0, 0] },
      { name: 'negatives', args: [[-2, 3, -1]], expected: [-3, 2, -6] },
      { name: 'all ones', args: [[1, 1, 1, 1]], expected: [1, 1, 1, 1] },
      { name: 'zero at the end', args: [[3, 2, 4, 0]], expected: [0, 0, 0, 24] },
    ],
    hints: [
      'Division breaks as soon as a zero appears, and it is not allowed anyway. Think about what is to the left and to the right of each spot.',
      'The answer at i is (product of everything left of i) times (product of everything right of i). Build the left products in one pass.',
      'Store the left products directly in the answer list, then sweep right to left with a running suffix product to avoid a second array.',
    ],
  },
};

export default problem;
