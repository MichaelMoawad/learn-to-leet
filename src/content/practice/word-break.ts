// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'word-break',
  source: { leetcode: 139, title: 'Word Break' },
  title: 'Word Break',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Prefix reachability DP',
  problem: {
    statement: [
      'A hashtag generator receives one long string with all the spaces removed, and you need to know whether it can be split back into real words from a known list.',
      'Given a string `s` and a list `word_dict` of allowed words, return `true` if `s` can be cut into a sequence of one or more words from the list, and `false` otherwise.',
      'The same word may be used any number of times, and every character of `s` must be used.',
    ],
    examples: [
      { input: 's = "sunsetbeach", word_dict = ["sun", "set", "beach", "bea"]', output: 'true', note: 'sun + set + beach.' },
      { input: 's = "roadmaps", word_dict = ["road", "map"]', output: 'false', note: 'The final "s" is left over.' },
    ],
    constraints: ['1 <= s.length <= 300', '1 <= word_dict.length <= 1000', '1 <= word_dict[i].length <= 20', 'All strings use lowercase English letters, and the words are distinct.'],
  },
  challenge: {
    entry: { python: 'word_break', typescript: 'wordBreak' },
    params: [
      { name: 's', type: 'json' },
      { name: 'word_dict', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def word_break(s: str, word_dict: list[str]) -> bool:
    # Return True if s can be split into words from word_dict.
    pass
`,
      typescript: `function wordBreak(s: string, word_dict: string[]): boolean {
  // Return true if s can be split into words from word_dict.
  return false;
}
`,
    },
    solution: {
      python: `def word_break(s: str, word_dict: list[str]) -> bool:
    words = set(word_dict)
    # ok[i] is True when the first i characters can be split into words.
    ok = [True] + [False] * len(s)
    for end in range(1, len(s) + 1):
        for start in range(end):
            if ok[start] and s[start:end] in words:
                ok[end] = True
                break
    return ok[len(s)]
`,
      typescript: `function wordBreak(s: string, word_dict: string[]): boolean {
  const words = new Set(word_dict);
  // ok[i] is true when the first i characters can be split into words.
  const ok: boolean[] = new Array(s.length + 1).fill(false);
  ok[0] = true;
  for (let end = 1; end <= s.length; end++) {
    for (let start = 0; start < end; start++) {
      if (ok[start] && words.has(s.slice(start, end))) {
        ok[end] = true;
        break;
      }
    }
  }
  return ok[s.length];
}
`,
    },
    tests: [
      { name: 'worked example', args: ['sunsetbeach', ['sun', 'set', 'beach', 'bea']], expected: true },
      { name: 'leftover letter', args: ['roadmaps', ['road', 'map']], expected: false },
      { name: 'single word matches', args: ['a', ['a']], expected: true },
      { name: 'single word misses', args: ['a', ['b']], expected: false },
      { name: 'word reused', args: ['xyxyxy', ['xy']], expected: true },
      { name: 'longest prefix first is a trap', args: ['abcd', ['ab', 'abc', 'cd']], expected: true },
      { name: 'many ways, none finish', args: ['aaaaaaab', ['a', 'aa', 'aaa']], expected: false },
      { name: 'words stuck together', args: ['catdogbird', ['cat', 'dog', 'bird', 'catdog']], expected: true },
    ],
    hints: [
      'Ask a smaller question: can the first i characters be split? The answer depends on shorter prefixes.',
      'Prefix i works if some earlier prefix j works and the slice from j to i is a word. Store the words in a set for quick checks.',
      'Start with prefix 0 marked true (the empty string), and do not try to commit to the longest word at each step.',
    ],
  },
};

export default problem;
