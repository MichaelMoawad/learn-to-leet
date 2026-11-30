// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
// Every test has exactly one shortest window, so the answer is unique.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'minimum-window-substring',
  source: { leetcode: 76, title: 'Minimum Window Substring' },
  title: 'Minimum Window Substring',
  difficulty: 'hard',
  category: 'String',
  pattern: 'Sliding window cover',
  problem: {
    statement: [
      'A radio operator logs a stream of characters `s` and is waiting to hear every character of a code `t`. Characters in `t` may repeat, and each repeat must be heard as many times as it appears in `t`.',
      'Return the shortest contiguous piece of `s` that contains every character of `t` with at least the required counts. If no piece does, return the empty string `""`.',
      'The tests are built so that the shortest piece is always unique.',
    ],
    examples: [
      { input: 's = "kqzaxbbcaz", t = "abc"', output: '"bca"', note: 'The window "axbbc" also works but is longer.' },
      { input: 's = "sunnysun", t = "nun"', output: '"unn"', note: 'Two n and one u are needed.' },
    ],
    constraints: ['1 <= s.length, t.length <= 100000', 's and t use English letters, case sensitive'],
  },
  challenge: {
    entry: { python: 'min_window', typescript: 'minWindow' },
    params: [
      { name: 's', type: 'json' },
      { name: 't', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def min_window(s: str, t: str) -> str:
    # Return the shortest piece of s holding every character of t, or "".
    return ""
`,
      typescript: `function minWindow(s: string, t: string): string {
  // Return the shortest piece of s holding every character of t, or "".
  return '';
}
`,
    },
    solution: {
      python: `def min_window(s: str, t: str) -> str:
    need = collections.Counter(t)
    missing = len(t)  # characters still required, counting repeats
    left = 0
    best_start, best_len = 0, math.inf
    for right, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1
        need[ch] -= 1
        if missing == 0:
            # Shrink from the left while the window stays valid.
            while need[s[left]] < 0:
                need[s[left]] += 1
                left += 1
            if right - left + 1 < best_len:
                best_start, best_len = left, right - left + 1
            # Drop the leftmost needed character to look for the next window.
            need[s[left]] += 1
            missing += 1
            left += 1
    return "" if best_len == math.inf else s[best_start:best_start + best_len]
`,
      typescript: `function minWindow(s: string, t: string): string {
  const need = new Map<string, number>();
  for (const ch of t) need.set(ch, (need.get(ch) ?? 0) + 1);
  let missing = t.length; // characters still required, counting repeats
  let left = 0;
  let bestStart = 0;
  let bestLen = Infinity;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if ((need.get(ch) ?? 0) > 0) missing--;
    need.set(ch, (need.get(ch) ?? 0) - 1);
    if (missing === 0) {
      // Shrink from the left while the window stays valid.
      while ((need.get(s[left]) ?? 0) < 0) {
        need.set(s[left], need.get(s[left])! + 1);
        left++;
      }
      if (right - left + 1 < bestLen) {
        bestStart = left;
        bestLen = right - left + 1;
      }
      // Drop the leftmost needed character to look for the next window.
      need.set(s[left], need.get(s[left])! + 1);
      missing++;
      left++;
    }
  }
  return bestLen === Infinity ? '' : s.slice(bestStart, bestStart + bestLen);
}
`,
    },
    tests: [
      { name: 'worked example', args: ['kqzaxbbcaz', 'abc'], expected: 'bca' },
      { name: 'repeated characters needed', args: ['sunnysun', 'nun'], expected: 'unn' },
      { name: 'single character match', args: ['q', 'q'], expected: 'q' },
      { name: 'character missing entirely', args: ['abc', 'd'], expected: '' },
      { name: 't longer than s', args: ['ab', 'abc'], expected: '' },
      { name: 'whole string is the window', args: ['xyz', 'zyx'], expected: 'xyz' },
      { name: 'counts matter, not just presence', args: ['abab', 'aab'], expected: 'aba' },
      { name: 'not enough repeats', args: ['abcd', 'aa'], expected: '' },
      { name: 'case sensitive', args: ['aA', 'A'], expected: 'A' },
      { name: 'window is at the very end', args: ['zzzyxw', 'yw'], expected: 'yxw' },
    ],
    hints: [
      'Count what t needs. A window is valid once every needed character appears at least as often as t requires.',
      'Expand the right edge until the window is valid, then move the left edge as far as possible while it stays valid, and record its length.',
      'Track how many needed characters are still missing, counting repeats, instead of comparing two maps each step. That keeps every step O(1).',
    ],
  },
};

export default problem;
