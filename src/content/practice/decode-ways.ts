// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'decode-ways',
  source: { leetcode: 91, title: 'Decode Ways' },
  title: 'Decode Ways',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Count with two states',
  problem: {
    statement: [
      'A radio station sends numbers as secret messages. Each letter is replaced by its position in the alphabet: `A` is 1, `B` is 2, and so on up to `Z` as 26. The letters are written one after another with no separators.',
      'Given the digit string `s`, return how many different letter messages it could stand for. A code never starts with 0, so `06` is not a valid code, and `0` alone is not either.',
      'If the string cannot be read at all, return 0.',
    ],
    examples: [
      { input: 's = "114"', output: '3', note: '"1 1 4" reads AAD, "11 4" reads KD and "1 14" reads AN.' },
      { input: 's = "270"', output: '0', note: '"27" is too big and "0" cannot stand alone, so nothing works.' },
    ],
    constraints: ['1 <= s.length <= 100', 's contains only digits and may start with 0'],
  },
  challenge: {
    entry: { python: 'num_decodings', typescript: 'numDecodings' },
    params: [{ name: 's', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def num_decodings(s: str) -> int:
    # Return how many letter messages the digit string can stand for.
    return -1
`,
      typescript: `function numDecodings(s: string): number {
  // Return how many letter messages the digit string can stand for.
  return -1;
}
`,
    },
    solution: {
      python: `def num_decodings(s: str) -> int:
    # ways to read the prefixes ending one and two characters back
    prev, curr = 0, 1
    for i, ch in enumerate(s):
        nxt = 0
        if ch != "0":
            nxt += curr
        if i > 0 and 10 <= int(s[i - 1:i + 1]) <= 26:
            nxt += prev
        prev, curr = curr, nxt
    return curr
`,
      typescript: `function numDecodings(s: string): number {
  // ways to read the prefixes ending one and two characters back
  let prev = 0;
  let curr = 1;
  for (let i = 0; i < s.length; i++) {
    let next = 0;
    if (s[i] !== '0') next += curr;
    if (i > 0) {
      const two = Number(s.slice(i - 1, i + 1));
      if (two >= 10 && two <= 26) next += prev;
    }
    [prev, curr] = [curr, next];
  }
  return curr;
}
`,
    },
    tests: [
      { name: 'worked example', args: ['114'], expected: 3 },
      { name: 'too big and a lone zero', args: ['270'], expected: 0 },
      { name: 'single digit', args: ['7'], expected: 1 },
      { name: 'lone zero', args: ['0'], expected: 0 },
      { name: 'ten is one code', args: ['10'], expected: 1 },
      { name: 'zero after a ten', args: ['100'], expected: 0 },
      { name: 'leading zero', args: ['301'], expected: 0 },
      { name: 'zero binds to the digit before it', args: ['2101'], expected: 1 },
      { name: 'four 26s', args: ['2626'], expected: 4 },
      { name: 'all ones grow like fibonacci', args: ['1111'], expected: 5 },
    ],
    hints: [
      'The ways to read the first i characters depend only on the ways to read the first i-1 and i-2 characters.',
      'A single digit adds the previous count if it is 1 to 9. A pair of digits adds the count from two back if the pair is between 10 and 26.',
      'Zeros are the trap: a 0 can only be used as the second half of 10 or 20, never alone.',
    ],
  },
};

export default problem;
