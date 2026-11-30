// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'sum-of-two-integers',
  source: { leetcode: 371, title: 'Sum of Two Integers' },
  title: 'Sum of Two Integers',
  difficulty: 'medium',
  category: 'Binary',
  pattern: 'XOR plus carry',
  problem: {
    statement: [
      'Imagine a calculator whose `+` and `-` keys are broken, but the bitwise keys still work. Given two integers `a` and `b`, return their sum without using the `+` or `-` operators.',
      'Both inputs and the answer fit in 32-bit signed integers. In Python, integers have no fixed width, so you will need to mask results to 32 bits and convert back to a negative number when the sign bit is set.',
    ],
    examples: [
      { input: 'a = 6, b = 5', output: '11' },
      { input: 'a = -4, b = 9', output: '5', note: 'Negative numbers work too.' },
    ],
    constraints: ['-1000 <= a, b <= 1000', 'a, b and a + b fit in a 32-bit signed integer.'],
  },
  challenge: {
    entry: { python: 'get_sum', typescript: 'getSum' },
    params: [
      { name: 'a', type: 'json' },
      { name: 'b', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def get_sum(a: int, b: int) -> int:
    # Return a + b using only bitwise operators and loops.
    pass
`,
      typescript: `function getSum(a: number, b: number): number {
  // Return a + b using only bitwise operators and loops.
  return 0.5;
}
`,
    },
    solution: {
      python: `def get_sum(a: int, b: int) -> int:
    mask = 0xFFFFFFFF
    while b != 0:
        # XOR adds without carry, AND shifted left is the carry.
        a, b = (a ^ b) & mask, ((a & b) << 1) & mask
    # If the 32-bit sign bit is set, convert back to a negative Python int.
    return a if a <= 0x7FFFFFFF else ~(a ^ mask)
`,
      typescript: `function getSum(a: number, b: number): number {
  while (b !== 0) {
    // XOR adds without carry, AND shifted left is the carry.
    const carry = (a & b) << 1;
    a = a ^ b;
    b = carry;
  }
  return a;
}
`,
    },
    tests: [
      { name: 'worked example', args: [6, 5], expected: 11 },
      { name: 'one negative', args: [-4, 9], expected: 5 },
      { name: 'both zero', args: [0, 0], expected: 0 },
      { name: 'zero and a value', args: [0, 37], expected: 37 },
      { name: 'both negative', args: [-8, -3], expected: -11 },
      { name: 'cancels to zero', args: [15, -15], expected: 0 },
      { name: 'long carry chain', args: [255, 1], expected: 256 },
      { name: 'negative result from mixed signs', args: [3, -10], expected: -7 },
    ],
    hints: [
      'Add two bits by hand: XOR gives the sum bit, AND gives the carry bit. The carry belongs one position to the left.',
      'Repeat: new a = a XOR b, new b = (a AND b) shifted left by one. Stop when there is no carry left.',
      'Python integers never overflow, so a negative carry would loop forever. Mask to 32 bits each step, and at the end map values above 0x7FFFFFFF back to negative.',
    ],
  },
};

export default problem;
