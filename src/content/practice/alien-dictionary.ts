// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain, judged by the alienOrder validator
// (any valid order passes; `expected` shows one of them).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'alien-dictionary',
  source: { leetcode: 269, title: 'Alien Dictionary' },
  title: 'Alien Dictionary',
  difficulty: 'hard',
  category: 'Graph',
  pattern: 'Topological sort',
  problem: {
    statement: [
      'An alien language uses lowercase English letters, but in an order of its own. You found a page of its dictionary: `words`, sorted by that alien order.',
      'Return a string holding every letter that appears in `words` exactly once, arranged in an order that keeps the list sorted. If several orders work, return any of them. If no order can explain the list, return `""`.',
    ],
    examples: [
      { input: 'words = ["tk", "te", "ke", "ee"]', output: '"tke"', note: 't comes before k, and k comes before e.' },
      { input: 'words = ["mo", "m"]', output: '""', note: 'A word can never come before its own prefix.' },
    ],
    constraints: ['1 <= words.length <= 100', '1 <= words[i].length <= 100', 'Words use only a to z'],
  },
  challenge: {
    entry: { python: 'alien_order', typescript: 'alienOrder' },
    params: [{ name: 'words', type: 'json' }],
    returns: 'json',
    compare: { validator: 'alienOrder' },
    starter: {
      python: `def alien_order(words: list[str]) -> str:
    # Return the letters in an order that keeps words sorted, or "" if none does.
    return ""
`,
      typescript: `function alienOrder(words: string[]): string {
  // Return the letters in an order that keeps words sorted, or "" if none does.
  return '';
}
`,
    },
    solution: {
      python: `def alien_order(words: list[str]) -> str:
    after = {c: set() for w in words for c in w}  # letter -> letters that come later
    indegree = {c: 0 for c in after}
    for a, b in zip(words, words[1:]):
        for x, y in zip(a, b):
            if x != y:
                if y not in after[x]:
                    after[x].add(y)
                    indegree[y] += 1
                break
        else:
            if len(a) > len(b):
                return ""
    queue = deque(c for c in indegree if indegree[c] == 0)
    order = []
    while queue:
        c = queue.popleft()
        order.append(c)
        for d in after[c]:
            indegree[d] -= 1
            if indegree[d] == 0:
                queue.append(d)
    return "".join(order) if len(order) == len(after) else ""
`,
      typescript: `function alienOrder(words: string[]): string {
  const after = new Map<string, Set<string>>(); // letter -> letters that come later
  const indegree = new Map<string, number>();
  for (const w of words) for (const c of w) {
    if (!after.has(c)) after.set(c, new Set());
    indegree.set(c, 0);
  }
  for (let i = 0; i + 1 < words.length; i++) {
    const [a, b] = [words[i], words[i + 1]];
    const n = Math.min(a.length, b.length);
    let j = 0;
    while (j < n && a[j] === b[j]) j++;
    if (j === n) {
      if (a.length > b.length) return '';
      continue;
    }
    if (!after.get(a[j])!.has(b[j])) {
      after.get(a[j])!.add(b[j]);
      indegree.set(b[j], indegree.get(b[j])! + 1);
    }
  }
  const queue = [...indegree].filter(([, d]) => d === 0).map(([c]) => c);
  const order: string[] = [];
  while (queue.length) {
    const c = queue.shift()!;
    order.push(c);
    for (const d of after.get(c)!) {
      indegree.set(d, indegree.get(d)! - 1);
      if (indegree.get(d) === 0) queue.push(d);
    }
  }
  return order.length === after.size ? order.join('') : '';
}
`,
    },
    tests: [
      { name: 'worked example', args: [['tk', 'te', 'ke', 'ee']], expected: 'tke' },
      { name: 'word before its prefix', args: [['mo', 'm']], expected: '' },
      { name: 'one word, any order', args: [['bad']], expected: 'bad' },
      { name: 'contradiction', args: [['x', 'y', 'x']], expected: '' },
      { name: 'only the first difference counts', args: [['ca', 'ac']], expected: 'ca' },
      { name: 'a letter with no rule', args: [['ab', 'aq', 'z']], expected: 'abqz' },
      { name: 'longer chain', args: [['pq', 'pr', 'qs', 'rs', 'rt']], expected: 'pqrst' },
    ],
    hints: [
      'Compare each pair of neighbouring words. The first position where they differ tells you one letter comes before another; nothing after it tells you anything.',
      'Those rules form a directed graph of letters. An order that respects every edge is a topological sort, and a cycle means there is no valid order.',
      'Watch for a longer word placed before its own prefix, such as "mo" before "m". That page cannot be sorted.',
    ],
  },
};

export default problem;
