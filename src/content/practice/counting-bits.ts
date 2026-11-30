// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'counting-bits',
  source: { leetcode: 338, title: 'Counting Bits' },
  title: 'Counting Bits',
  difficulty: 'easy',
  category: 'Binary',
  pattern: 'DP on bit shifts',
  problem: {
    statement: [
      'A hardware team wants a lookup table that says how many bits are switched on in every number from `0` up to a limit.',
      'Given a non-negative integer `n`, return a list of length `n + 1` where entry `i` is the count of `1` bits in the binary form of `i`.',
      'Counting each number bit by bit works, but try to fill the table in a single pass by reusing answers you already have.',
    ],
    examples: [
      { input: 'n = 6', output: '[0, 1, 1, 2, 1, 2, 2]', note: '5 is 101 in binary, so it has two 1 bits.' },
      { input: 'n = 2', output: '[0, 1, 1]' },
    ],
    constraints: ['0 <= n <= 100000'],
  },
  challenge: {
    entry: { python: 'count_bits', typescript: 'countBits' },
    params: [{ name: 'n', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def count_bits(n: int) -> list[int]:
    # Return a list where entry i is the number of 1 bits in i, for i from 0 to n.
    pass
`,
      typescript: `function countBits(n: number): number[] {
  // Return an array where entry i is the number of 1 bits in i, for i from 0 to n.
  return [];
}
`,
    },
    solution: {
      python: `def count_bits(n: int) -> list[int]:
    bits = [0] * (n + 1)
    for i in range(1, n + 1):
        # i has the same bits as i // 2, plus its lowest bit.
        bits[i] = bits[i >> 1] + (i & 1)
    return bits
`,
      typescript: `function countBits(n: number): number[] {
  const bits: number[] = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    // i has the same bits as i >> 1, plus its lowest bit.
    bits[i] = bits[i >> 1] + (i & 1);
  }
  return bits;
}
`,
    },
    tests: [
      { name: 'worked example', args: [6], expected: [0, 1, 1, 2, 1, 2, 2] },
      { name: 'small limit', args: [2], expected: [0, 1, 1] },
      { name: 'zero only', args: [0], expected: [0] },
      { name: 'one', args: [1], expected: [0, 1] },
      { name: 'just past a power of two', args: [8], expected: [0, 1, 1, 2, 1, 2, 2, 3, 1] },
      { name: 'all ones at 15', args: [15], expected: [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4] },
      { name: 'power of two resets to one', args: [16], expected: [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4, 1] },
    ],
    hints: [
      'Write out the answers for 0 to 8 and compare each one with the answer for a smaller number. Do you see a repeat?',
      'Shifting a number right by one drops its lowest bit. So i has the same count as i >> 1, plus one if i is odd.',
      'Fill the list from left to right so the smaller answer is always ready when you need it.',
    ],
  },
};

export default problem;
