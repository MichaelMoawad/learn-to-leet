// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'contains-duplicate',
  source: { leetcode: 217, title: 'Contains Duplicate' },
  title: 'Contains Duplicate',
  difficulty: 'easy',
  category: 'Array',
  pattern: 'Hash set',
  problem: {
    statement: [
      'A list of ticket numbers came back from the box office, and someone suspects a ticket was scanned twice.',
      'Given the list `nums`, return `true` if any value appears at least two times, and `false` if every value is different.',
    ],
    examples: [
      { input: 'nums = [4, 9, 2, 9]', output: 'true', note: 'The value 9 shows up twice.' },
      { input: 'nums = [8, 3, 5]', output: 'false' },
    ],
    constraints: ['1 <= nums.length <= 100000', '-1000000000 <= nums[i] <= 1000000000'],
  },
  challenge: {
    entry: { python: 'contains_duplicate', typescript: 'containsDuplicate' },
    params: [{ name: 'nums', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def contains_duplicate(nums: list[int]) -> bool:
    # Return True if some value appears at least twice.
    pass
`,
      typescript: `function containsDuplicate(nums: number[]): boolean {
  // Return true if some value appears at least twice.
  return false;
}
`,
    },
    solution: {
      python: `def contains_duplicate(nums: list[int]) -> bool:
    seen = set()
    for num in nums:
        if num in seen:
            return True
        seen.add(num)
    return False
`,
      typescript: `function containsDuplicate(nums: number[]): boolean {
  const seen = new Set<number>();
  for (const num of nums) {
    if (seen.has(num)) return true;
    seen.add(num);
  }
  return false;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[4, 9, 2, 9]], expected: true },
      { name: 'all different', args: [[8, 3, 5]], expected: false },
      { name: 'one ticket', args: [[7]], expected: false },
      { name: 'repeat is not next to its twin', args: [[5, 1, 5]], expected: true },
      { name: 'negatives and zero', args: [[-2, 0, 3, -2]], expected: true },
      { name: 'repeat at the very end', args: [[10, 20, 30, 40, 50, 60, 10]], expected: true },
      { name: 'long list, no repeats', args: [[6, -6, 12, -12, 18, -18, 0]], expected: false },
    ],
    hints: [
      'Comparing every pair works but takes O(n²) time. Can you remember what you have already seen instead?',
      'Keep a set of the values you have passed. Before adding a value, check whether it is already there.',
    ],
  },
};

export default problem;
