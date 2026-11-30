// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
// Every test has exactly one longest palindrome, so the answer is unique.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'longest-palindromic-substring',
  source: { leetcode: 5, title: 'Longest Palindromic Substring' },
  title: 'Longest Palindromic Substring',
  difficulty: 'medium',
  category: 'String',
  pattern: 'Expand around center',
  problem: {
    statement: [
      'A palindrome reads the same forwards and backwards. A substring is a contiguous piece of a string.',
      'Given a string `s`, return its longest palindromic substring. The tests are built so that the longest one is always unique, so you never have to choose between ties.',
    ],
    examples: [
      { input: 's = "xabaczzy"', output: '"aba"' },
      { input: 's = "noonwall"', output: '"noon"', note: 'An even-length palindrome centers between two letters.' },
    ],
    constraints: ['1 <= s.length <= 1000', 's uses lowercase English letters only'],
  },
  challenge: {
    entry: { python: 'longest_palindrome', typescript: 'longestPalindrome' },
    params: [{ name: 's', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def longest_palindrome(s: str) -> str:
    # Return the longest substring of s that is a palindrome.
    return ""
`,
      typescript: `function longestPalindrome(s: string): string {
  // Return the longest substring of s that is a palindrome.
  return '';
}
`,
    },
    solution: {
      python: `def longest_palindrome(s: str) -> str:
    best_start, best_len = 0, 1

    def expand(left: int, right: int) -> None:
        nonlocal best_start, best_len
        while left >= 0 and right < len(s) and s[left] == s[right]:
            left -= 1
            right += 1
        # The loop overshoots by one step on each side.
        if right - left - 1 > best_len:
            best_start, best_len = left + 1, right - left - 1

    for i in range(len(s)):
        expand(i, i)      # odd length, centered on a letter
        expand(i, i + 1)  # even length, centered between two letters
    return s[best_start:best_start + best_len]
`,
      typescript: `function longestPalindrome(s: string): string {
  let bestStart = 0;
  let bestLen = 1;

  function expand(left: number, right: number): void {
    while (left >= 0 && right < s.length && s[left] === s[right]) {
      left--;
      right++;
    }
    // The loop overshoots by one step on each side.
    if (right - left - 1 > bestLen) {
      bestStart = left + 1;
      bestLen = right - left - 1;
    }
  }

  for (let i = 0; i < s.length; i++) {
    expand(i, i); // odd length, centered on a letter
    expand(i, i + 1); // even length, centered between two letters
  }
  return s.slice(bestStart, bestStart + bestLen);
}
`,
    },
    tests: [
      { name: 'worked example', args: ['xabaczzy'], expected: 'aba' },
      { name: 'even length wins', args: ['noonwall'], expected: 'noon' },
      { name: 'one letter', args: ['q'], expected: 'q' },
      { name: 'smallest even palindrome', args: ['abcdd'], expected: 'dd' },
      { name: 'whole string', args: ['level'], expected: 'level' },
      { name: 'all the same letter', args: ['aaaa'], expected: 'aaaa' },
      { name: 'even palindrome at the start', args: ['xyyxabc'], expected: 'xyyx' },
      { name: 'odd palindrome in the middle', args: ['abcdcbxy'], expected: 'bcdcb' },
      { name: 'mirror substring is not a palindrome', args: ['cabxyzbackk'], expected: 'kk' },
    ],
    hints: [
      'Every palindrome mirrors around a center. A string of length n has 2n - 1 centers: n letters and n - 1 gaps between letters.',
      'From each center, expand outward while the two ends match, and remember the longest span found.',
      'Do not forget the even case. Run the expansion from (i, i) for odd lengths and from (i, i + 1) for even ones.',
    ],
  },
};

export default problem;
