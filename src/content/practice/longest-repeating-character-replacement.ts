// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'longest-repeating-character-replacement',
  source: { leetcode: 424, title: 'Longest Repeating Character Replacement' },
  title: 'Longest Repeating Character Replacement',
  difficulty: 'medium',
  category: 'String',
  pattern: 'Sliding window counts',
  problem: {
    statement: [
      'A sign painter has a banner `s` made of uppercase letters. The client wants the longest possible stretch of one repeated letter, and the painter may repaint at most `k` letters, each into any uppercase letter.',
      'Return the length of the longest run of identical letters that can be made this way.',
    ],
    examples: [
      { input: 's = "MOONS", k = 1', output: '3', note: 'Repaint the M to get "OOONS".' },
      { input: 's = "RRRBR", k = 1', output: '5', note: 'Repaint the single B.' },
    ],
    constraints: ['1 <= s.length <= 100000', 's uses uppercase English letters only', '0 <= k <= s.length'],
  },
  challenge: {
    entry: { python: 'character_replacement', typescript: 'characterReplacement' },
    params: [
      { name: 's', type: 'json' },
      { name: 'k', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def character_replacement(s: str, k: int) -> int:
    # Return the longest run of one letter reachable with at most k repaints.
    return 0
`,
      typescript: `function characterReplacement(s: string, k: number): number {
  // Return the longest run of one letter reachable with at most k repaints.
  return 0;
}
`,
    },
    solution: {
      python: `def character_replacement(s: str, k: int) -> int:
    counts: dict[str, int] = {}
    left = 0
    best_count = 0  # highest count of one letter seen in any window so far
    best = 0
    for right, ch in enumerate(s):
        counts[ch] = counts.get(ch, 0) + 1
        best_count = max(best_count, counts[ch])
        # The window needs (size - best_count) repaints; shrink while that exceeds k.
        if (right - left + 1) - best_count > k:
            counts[s[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best
`,
      typescript: `function characterReplacement(s: string, k: number): number {
  const counts = new Map<string, number>();
  let left = 0;
  let bestCount = 0; // highest count of one letter seen in any window so far
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
    bestCount = Math.max(bestCount, counts.get(ch)!);
    // The window needs (size - bestCount) repaints; shrink while that exceeds k.
    if (right - left + 1 - bestCount > k) {
      counts.set(s[left], counts.get(s[left])! - 1);
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    tests: [
      { name: 'worked example', args: ['MOONS', 1], expected: 3 },
      { name: 'one stray letter', args: ['RRRBR', 1], expected: 5 },
      { name: 'single letter', args: ['A', 0], expected: 1 },
      { name: 'no repaints allowed', args: ['ABCD', 0], expected: 1 },
      { name: 'enough repaints for everything', args: ['ABCD', 3], expected: 4 },
      { name: 'k larger than needed', args: ['AB', 10], expected: 2 },
      { name: 'already one letter', args: ['AAAA', 2], expected: 4 },
      { name: 'best run is in the middle', args: ['ABBBCDDD', 2], expected: 5 },
      { name: 'repaints spent on the minority', args: ['XXYXZZZ', 1], expected: 4 },
      { name: 'two letters alternate', args: ['ABABAB', 2], expected: 5 },
    ],
    hints: [
      'Think of a window: it can become one letter if the number of other letters inside it is at most k.',
      'Slide a window with a count per letter. The repaints needed are the window size minus the count of its most common letter.',
      'You do not have to lower the max count when the window shrinks. The answer only improves when the max count grows, so a stale value is safe.',
    ],
  },
};

export default problem;
