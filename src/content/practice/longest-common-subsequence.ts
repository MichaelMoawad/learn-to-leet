// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'longest-common-subsequence',
  source: { leetcode: 1143, title: 'Longest Common Subsequence' },
  title: 'Longest Common Subsequence',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Two-string DP grid',
  problem: {
    statement: [
      'Two editors each saved a version of a document title, and you want to know how much of the original wording both versions kept in the same order.',
      'Given two strings `text1` and `text2`, return the length of their longest common subsequence. A subsequence is formed by deleting zero or more characters without changing the order of the rest.',
      'If the strings share no characters, return `0`.',
    ],
    examples: [
      { input: 'text1 = "harvest", text2 = "have"', output: '4', note: 'The whole of "have" appears in "harvest" in order.' },
      { input: 'text1 = "abc", text2 = "xyz"', output: '0' },
    ],
    constraints: ['1 <= text1.length, text2.length <= 1000', 'Both strings use lowercase English letters only.'],
  },
  challenge: {
    entry: { python: 'longest_common_subsequence', typescript: 'longestCommonSubsequence' },
    params: [
      { name: 'text1', type: 'json' },
      { name: 'text2', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def longest_common_subsequence(text1: str, text2: str) -> int:
    # Return the length of the longest subsequence the two strings share.
    pass
`,
      typescript: `function longestCommonSubsequence(text1: string, text2: string): number {
  // Return the length of the longest subsequence the two strings share.
  return -1;
}
`,
    },
    solution: {
      python: `def longest_common_subsequence(text1: str, text2: str) -> int:
    # dp[i][j] is the answer for the first i letters of text1 and the first j of text2.
    dp = [[0] * (len(text2) + 1) for _ in range(len(text1) + 1)]
    for i in range(1, len(text1) + 1):
        for j in range(1, len(text2) + 1):
            if text1[i - 1] == text2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[len(text1)][len(text2)]
`,
      typescript: `function longestCommonSubsequence(text1: string, text2: string): number {
  // dp[i][j] is the answer for the first i letters of text1 and the first j of text2.
  const dp: number[][] = Array.from({ length: text1.length + 1 }, () => new Array(text2.length + 1).fill(0));
  for (let i = 1; i <= text1.length; i++) {
    for (let j = 1; j <= text2.length; j++) {
      if (text1[i - 1] === text2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp[text1.length][text2.length];
}
`,
    },
    tests: [
      { name: 'worked example', args: ['harvest', 'have'], expected: 4 },
      { name: 'nothing in common', args: ['abc', 'xyz'], expected: 0 },
      { name: 'single matching letter', args: ['a', 'a'], expected: 1 },
      { name: 'single letters differ', args: ['a', 'b'], expected: 0 },
      { name: 'shared tail', args: ['monday', 'sunday'], expected: 4 },
      { name: 'repeated letters count once per match', args: ['aaaa', 'aa'], expected: 2 },
      { name: 'reversed order shares one', args: ['xyz', 'zyx'], expected: 1 },
      { name: 'gaps in the first string', args: ['axbxcx', 'abc'], expected: 3 },
    ],
    hints: [
      'Compare the last characters. If they match, the answer is one more than the answer for both strings without that character.',
      'If they differ, drop the last character of one string or the other and take the larger result.',
      'Build a grid of size (len1 + 1) by (len2 + 1) with a row and column of zeros for the empty prefixes.',
    ],
  },
};

export default problem;
