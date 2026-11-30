// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'palindromic-substrings',
  source: { leetcode: 647, title: 'Palindromic Substrings' },
  title: 'Palindromic Substrings',
  difficulty: 'medium',
  category: 'String',
  pattern: 'Expand around center',
  problem: {
    statement: [
      'A palindrome reads the same forwards and backwards. A substring is a contiguous piece of a string, identified by where it starts and ends.',
      'Given a string `s`, return how many of its substrings are palindromes. Substrings at different positions count separately, even when they hold the same letters, and a single letter is a palindrome.',
    ],
    examples: [
      { input: 's = "noon"', output: '6', note: '"n", "o", "o", "n", "oo" and "noon".' },
      { input: 's = "level"', output: '7', note: 'The five letters, plus "eve" and "level".' },
    ],
    constraints: ['1 <= s.length <= 1000', 's uses lowercase English letters only'],
  },
  challenge: {
    entry: { python: 'count_substrings', typescript: 'countSubstrings' },
    params: [{ name: 's', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def count_substrings(s: str) -> int:
    # Return the number of palindromic substrings, counted by position.
    return 0
`,
      typescript: `function countSubstrings(s: string): number {
  // Return the number of palindromic substrings, counted by position.
  return 0;
}
`,
    },
    solution: {
      python: `def count_substrings(s: str) -> int:
    count = 0

    def expand(left: int, right: int) -> int:
        found = 0
        while left >= 0 and right < len(s) and s[left] == s[right]:
            found += 1  # each successful step is one more palindrome
            left -= 1
            right += 1
        return found

    for i in range(len(s)):
        count += expand(i, i)      # odd length
        count += expand(i, i + 1)  # even length
    return count
`,
      typescript: `function countSubstrings(s: string): number {
  function expand(left: number, right: number): number {
    let found = 0;
    while (left >= 0 && right < s.length && s[left] === s[right]) {
      found++; // each successful step is one more palindrome
      left--;
      right++;
    }
    return found;
  }

  let count = 0;
  for (let i = 0; i < s.length; i++) {
    count += expand(i, i); // odd length
    count += expand(i, i + 1); // even length
  }
  return count;
}
`,
    },
    tests: [
      { name: 'worked example', args: ['noon'], expected: 6 },
      { name: 'odd palindrome inside', args: ['level'], expected: 7 },
      { name: 'one letter', args: ['q'], expected: 1 },
      { name: 'no repeats, singles only', args: ['abcd'], expected: 4 },
      { name: 'two equal letters', args: ['aa'], expected: 3 },
      { name: 'every substring is one', args: ['aaaa'], expected: 10 },
      { name: 'same text at two positions', args: ['abaaba'], expected: 11 },
      { name: 'even center inside an odd one', args: ['xxyxx'], expected: 9 },
    ],
    hints: [
      'Checking every substring works in O(n^3). Think about which palindromes grow out of a shared center instead.',
      'Every palindrome has a center: a letter, or the gap between two letters. Expand outward from each center and count each time the ends match.',
      'There are two kinds of center. Expand from (i, i) for odd lengths and (i, i + 1) for even lengths, and add both counts.',
    ],
  },
};

export default problem;
