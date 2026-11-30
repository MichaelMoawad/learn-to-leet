// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'number-of-1-bits',
  source: { leetcode: 191, title: 'Number of 1 Bits' },
  title: 'Number of 1 Bits',
  difficulty: 'easy',
  category: 'Binary',
  pattern: 'Clear lowest set bit',
  problem: {
    statement: [
      'A door lock stores its settings as a 32-bit unsigned integer, where each bit is one switch and a `1` means the switch is on.',
      'Given the integer `n`, return how many of its bits are `1`.',
    ],
    examples: [
      { input: 'n = 44', output: '3', note: '44 is 101100 in binary.' },
      { input: 'n = 64', output: '1', note: 'Only one switch is on.' },
    ],
    constraints: ['0 <= n <= 4294967295'],
  },
  challenge: {
    entry: { python: 'hamming_weight', typescript: 'hammingWeight' },
    params: [{ name: 'n', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def hamming_weight(n: int) -> int:
    # Return the number of 1 bits in n.
    pass
`,
      typescript: `function hammingWeight(n: number): number {
  // Return the number of 1 bits in n.
  return -1;
}
`,
    },
    solution: {
      python: `def hamming_weight(n: int) -> int:
    count = 0
    while n:
        n &= n - 1  # clears the lowest set bit
        count += 1
    return count
`,
      typescript: `function hammingWeight(n: number): number {
  let count = 0;
  while (n !== 0) {
    n = (n & (n - 1)) >>> 0; // clears the lowest set bit, kept unsigned
    count++;
  }
  return count;
}
`,
    },
    tests: [
      { name: 'worked example', args: [44], expected: 3 },
      { name: 'power of two', args: [64], expected: 1 },
      { name: 'zero', args: [0], expected: 0 },
      { name: 'one', args: [1], expected: 1 },
      { name: 'all low bits set', args: [255], expected: 8 },
      { name: 'top bit set', args: [2147483648], expected: 1 },
      { name: 'every bit set', args: [4294967295], expected: 32 },
      { name: 'alternating bits', args: [2863311530], expected: 16 },
    ],
    hints: [
      'You can check the lowest bit with n & 1 and shift right, looping up to 32 times.',
      'A faster trick: n & (n - 1) removes the lowest set bit. Count how many times you can do it before reaching zero.',
      'In TypeScript, bitwise operators produce signed 32-bit results, so values with the top bit set turn negative. Convert back with >>> 0 so the loop ends.',
    ],
  },
};

export default problem;
