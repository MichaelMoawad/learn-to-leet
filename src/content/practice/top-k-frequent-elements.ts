// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain with compare anyOrder (result order does not matter).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'top-k-frequent-elements',
  source: { leetcode: 347, title: 'Top K Frequent Elements' },
  title: 'Top K Frequent Elements',
  difficulty: 'medium',
  category: 'Heap',
  pattern: 'Bucket by frequency',
  problem: {
    statement: [
      'A streaming service logged which song id was played each time. Given the list of ids `nums` and a number `k`, return the `k` ids that were played most often.',
      'The answer may be returned in any order. Every test is built so that the `k` most frequent ids are unambiguous, with no ties at the cut-off. Aim for better than sorting everything by count.',
    ],
    examples: [
      { input: 'nums = [4, 4, 4, 7, 7, 2], k = 2', output: '[4, 7]', note: '4 appears three times, 7 twice, 2 once.' },
      { input: 'nums = [9], k = 1', output: '[9]' },
    ],
    constraints: ['1 <= nums.length <= 100000', '-10000 <= nums[i] <= 10000', '1 <= k <= number of distinct values', 'The top k set is unique'],
  },
  challenge: {
    entry: { python: 'top_k_frequent', typescript: 'topKFrequent' },
    params: [
      { name: 'nums', type: 'json' },
      { name: 'k', type: 'json' },
    ],
    returns: 'json',
    compare: 'anyOrder',
    starter: {
      python: `def top_k_frequent(nums: list[int], k: int) -> list[int]:
    # Return the k most frequent values, in any order.
    return []
`,
      typescript: `function topKFrequent(nums: number[], k: number): number[] {
  // Return the k most frequent values, in any order.
  return [];
}
`,
    },
    solution: {
      python: `def top_k_frequent(nums: list[int], k: int) -> list[int]:
    counts = {}
    for n in nums:
        counts[n] = counts.get(n, 0) + 1

    # Bucket by frequency: a value can appear at most len(nums) times.
    buckets = [[] for _ in range(len(nums) + 1)]
    for value, c in counts.items():
        buckets[c].append(value)

    out = []
    for c in range(len(nums), 0, -1):
        for value in buckets[c]:
            out.append(value)
            if len(out) == k:
                return out
    return out
`,
      typescript: `function topKFrequent(nums: number[], k: number): number[] {
  const counts = new Map<number, number>();
  for (const n of nums) counts.set(n, (counts.get(n) ?? 0) + 1);

  // Bucket by frequency: a value can appear at most nums.length times.
  const buckets: number[][] = Array.from({ length: nums.length + 1 }, () => []);
  for (const [value, c] of counts) buckets[c].push(value);

  const out: number[] = [];
  for (let c = nums.length; c > 0; c--) {
    for (const value of buckets[c]) {
      out.push(value);
      if (out.length === k) return out;
    }
  }
  return out;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[4, 4, 4, 7, 7, 2], 2], expected: [4, 7] },
      { name: 'single element', args: [[9], 1], expected: [9] },
      { name: 'negative values', args: [[5, 5, 6, 6, 6, -1, -1, -1, -1], 2], expected: [-1, 6] },
      { name: 'only the top one', args: [[5, 5, 6, 6, 6, -1, -1, -1, -1], 1], expected: [-1] },
      { name: 'k equals the distinct count', args: [[1, 2, 3], 3], expected: [1, 2, 3] },
      { name: 'zero is a value', args: [[3, 0, 0, 3, 3, 0, 0, 8, 8], 2], expected: [0, 3] },
      { name: 'frequent values are not the largest', args: [[10, 20, 20, 30, 30, 30, 40, 40, 40, 40], 3], expected: [40, 30, 20] },
      { name: 'first value is not frequent', args: [[0, 1, 1], 1], expected: [1] },
    ],
    hints: [
      'First count how often each value appears with a hash map.',
      'Sorting by count works but costs O(n log n). A min-heap of size k, or buckets indexed by frequency, can do better.',
      'With buckets, the index is the count and a count can never exceed `len(nums)`. Walk from the highest count down until you have collected k values.',
    ],
  },
};

export default problem;
