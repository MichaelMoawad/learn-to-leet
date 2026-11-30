// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'valid-anagram',
  source: { leetcode: 242, title: 'Valid Anagram' },
  title: 'Valid Anagram',
  difficulty: 'easy',
  category: 'String',
  pattern: 'Character counts',
  problem: {
    statement: [
      'Two words are anagrams when one can be rearranged into the other, using every letter exactly as many times as it appears.',
      'Given two strings `s` and `t`, return `true` if they are anagrams of each other, and `false` otherwise.',
    ],
    examples: [
      { input: 's = "moonlit", t = "tinmool"', output: 'true' },
      { input: 's = "lock", t = "look"', output: 'false', note: 'Same length, but the letter counts differ.' },
    ],
    constraints: ['1 <= s.length, t.length <= 50000', 's and t use lowercase English letters only'],
  },
  challenge: {
    entry: { python: 'is_anagram', typescript: 'isAnagram' },
    params: [
      { name: 's', type: 'json' },
      { name: 't', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def is_anagram(s: str, t: str) -> bool:
    # Return True if t is a rearrangement of s.
    pass
`,
      typescript: `function isAnagram(s: string, t: string): boolean {
  // Return true if t is a rearrangement of s.
  return false;
}
`,
    },
    solution: {
      python: `def is_anagram(s: str, t: str) -> bool:
    if len(s) != len(t):
        return False
    return collections.Counter(s) == collections.Counter(t)
`,
      typescript: `function isAnagram(s: string, t: string): boolean {
  if (s.length !== t.length) return false;
  const counts = new Map<string, number>();
  for (const ch of s) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  for (const ch of t) {
    const left = counts.get(ch) ?? 0;
    if (left === 0) return false;
    counts.set(ch, left - 1);
  }
  return true;
}
`,
    },
    tests: [
      { name: 'worked example', args: ['moonlit', 'tinmool'], expected: true },
      { name: 'same length, different counts', args: ['lock', 'look'], expected: false },
      { name: 'different lengths', args: ['ab', 'abc'], expected: false },
      { name: 'one letter, same', args: ['z', 'z'], expected: true },
      { name: 'one letter, different', args: ['a', 'b'], expected: false },
      { name: 'identical strings', args: ['rhythm', 'rhythm'], expected: true },
      { name: 'repeats split differently', args: ['aabb', 'abbb'], expected: false },
      { name: 'longer rearrangement', args: ['conversation', 'voicesranton'], expected: true },
    ],
    hints: [
      'Anagrams have the same length and the same count of every letter.',
      'Count the letters of one string, then walk the other and subtract. A count that would go below zero means no match.',
    ],
  },
};

export default problem;
