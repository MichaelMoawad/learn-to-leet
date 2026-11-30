// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'reverse-bits',
  source: { leetcode: 190, title: 'Reverse Bits' },
  title: 'Reverse Bits',
  difficulty: 'easy',
  category: 'Binary',
  pattern: 'Shift and build',
  problem: {
    statement: [
      'A legacy device sends a 32-bit unsigned integer with its bits in the wrong order, lowest bit first instead of highest.',
      'Given `n`, an unsigned 32-bit integer passed as a plain number, flip the order of its 32 bits and return the result, again as an unsigned 32-bit number.',
      'Treat `n` as exactly 32 bits wide, so leading zeros become trailing zeros after the flip. For example, 12 is 29 zeros followed by 1100.',
    ],
    examples: [
      { input: 'n = 12', output: '805306368', note: 'The two set bits move from positions 2 and 3 to positions 29 and 28.' },
      { input: 'n = 1', output: '2147483648' },
    ],
    constraints: ['0 <= n <= 4294967295'],
  },
  challenge: {
    entry: { python: 'reverse_bits', typescript: 'reverseBits' },
    params: [{ name: 'n', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def reverse_bits(n: int) -> int:
    # Return n with its 32 bits in reverse order, as an unsigned integer.
    pass
`,
      typescript: `function reverseBits(n: number): number {
  // Return n with its 32 bits in reverse order, as an unsigned integer.
  return -1;
}
`,
    },
    solution: {
      python: `def reverse_bits(n: int) -> int:
    result = 0
    for _ in range(32):
        # Push the lowest bit of n onto the end of result.
        result = (result << 1) | (n & 1)
        n >>= 1
    return result
`,
      typescript: `function reverseBits(n: number): number {
  let result = 0;
  for (let i = 0; i < 32; i++) {
    // Push the lowest bit of n onto the end of result.
    result = (result << 1) | (n & 1);
    n >>>= 1;
  }
  // Bitwise operators give signed values, so convert back to unsigned.
  return result >>> 0;
}
`,
    },
    tests: [
      { name: 'worked example', args: [12], expected: 805306368 },
      { name: 'lowest bit becomes highest', args: [1], expected: 2147483648 },
      { name: 'zero', args: [0], expected: 0 },
      { name: 'all ones', args: [4294967295], expected: 4294967295 },
      { name: 'highest bit becomes lowest', args: [2147483648], expected: 1 },
      { name: 'two bits', args: [6], expected: 1610612736 },
      { name: 'mixed pattern, result is above 2^31', args: [43], expected: 3556769792 },
    ],
    hints: [
      'Loop exactly 32 times. Each pass, take the lowest bit of n and append it to the end of your result.',
      'Shift the result left by one before adding the new bit, and shift n right by one to expose the next bit.',
      'In JavaScript, bitwise operators return signed 32-bit values. Finish with an unsigned shift so large results are not negative.',
    ],
  },
};

export default problem;
