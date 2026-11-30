// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: design (a class driven by operations).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'find-median-from-data-stream',
  source: { leetcode: 295, title: 'Find Median from Data Stream' },
  title: 'Find Median from Data Stream',
  difficulty: 'hard',
  category: 'Heap',
  pattern: 'Two heaps',
  problem: {
    statement: [
      'A sensor sends temperature readings one at a time, and a dashboard wants the median reading so far after any of them. Build a `MedianFinder` class.',
      '- `addNum(num)` records a new reading.\n- `findMedian()` returns the median of all readings so far: the middle value when the count is odd, or the average of the two middle values when it is even.',
      'Each test creates one `MedianFinder`, then makes the calls in `operations` with the matching `args`. The expected list has one result per call, `null` for the constructor and for `addNum`. `findMedian` is only called after at least one reading.',
    ],
    examples: [
      {
        input: 'operations = ["MedianFinder", "addNum", "addNum", "findMedian", "addNum", "findMedian"], args = [[], [6], [10], [], [2], []]',
        output: '[null, null, null, 8, null, 6]',
        note: 'The readings 6 and 10 average to 8. Adding 2 makes 2, 6, 10, whose middle is 6.',
      },
    ],
    constraints: ['-100000 <= num <= 100000', 'At most 50000 calls in total', 'findMedian is never called on an empty stream'],
  },
  challenge: {
    entry: { python: 'MedianFinder', typescript: 'MedianFinder' },
    params: [
      { name: 'operations', type: 'json' },
      { name: 'args', type: 'json' },
    ],
    returns: 'json',
    design: { className: 'MedianFinder' },
    starter: {
      python: `class MedianFinder:
    def __init__(self):
        pass

    def addNum(self, num: int) -> None:
        pass

    def findMedian(self) -> float:
        return 0.0
`,
      typescript: `class MedianFinder {
  constructor() {}

  addNum(num: number): void {}

  findMedian(): number {
    return 0;
  }
}
`,
    },
    solution: {
      python: `class MedianFinder:
    def __init__(self):
        self.low = []   # max-heap of the smaller half, stored negated
        self.high = []  # min-heap of the larger half

    def addNum(self, num: int) -> None:
        # Push through the low half so the halves stay ordered, then rebalance sizes.
        heapq.heappush(self.low, -num)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def findMedian(self) -> float:
        if len(self.low) > len(self.high):
            return float(-self.low[0])
        return (-self.low[0] + self.high[0]) / 2
`,
      typescript: `class Heap {
  private items: number[] = [];

  // before(a, b) is true when a should be closer to the top than b.
  constructor(private before: (a: number, b: number) => boolean) {}

  get size(): number {
    return this.items.length;
  }

  peek(): number {
    return this.items[0];
  }

  push(value: number): void {
    const a = this.items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.before(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  pop(): number {
    const a = this.items;
    const top = a[0];
    const last = a.pop()!;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let best = i;
        if (l < a.length && this.before(a[l], a[best])) best = l;
        if (r < a.length && this.before(a[r], a[best])) best = r;
        if (best === i) break;
        [a[i], a[best]] = [a[best], a[i]];
        i = best;
      }
    }
    return top;
  }
}

class MedianFinder {
  private low = new Heap((a, b) => a > b); // max-heap of the smaller half
  private high = new Heap((a, b) => a < b); // min-heap of the larger half

  addNum(num: number): void {
    // Push through the low half so the halves stay ordered, then rebalance sizes.
    this.low.push(num);
    this.high.push(this.low.pop());
    if (this.high.size > this.low.size) this.low.push(this.high.pop());
  }

  findMedian(): number {
    if (this.low.size > this.high.size) return this.low.peek();
    return (this.low.peek() + this.high.peek()) / 2;
  }
}
`,
    },
    tests: [
      {
        name: 'worked example',
        args: [['MedianFinder', 'addNum', 'addNum', 'findMedian', 'addNum', 'findMedian'], [[], [6], [10], [], [2], []]],
        expected: [null, null, null, 8, null, 6],
      },
      { name: 'single reading', args: [['MedianFinder', 'addNum', 'findMedian'], [[], [5], []]], expected: [null, null, 5] },
      {
        name: 'half values',
        args: [['MedianFinder', 'addNum', 'addNum', 'findMedian'], [[], [1], [2], []]],
        expected: [null, null, null, 1.5],
      },
      {
        name: 'negative readings',
        args: [['MedianFinder', 'addNum', 'addNum', 'findMedian', 'addNum', 'findMedian'], [[], [-3], [-1], [], [-2], []]],
        expected: [null, null, null, -2, null, -2],
      },
      {
        name: 'all equal',
        args: [['MedianFinder', 'addNum', 'addNum', 'addNum', 'findMedian'], [[], [4], [4], [4], []]],
        expected: [null, null, null, null, 4],
      },
      {
        name: 'descending input',
        args: [
          ['MedianFinder', 'addNum', 'findMedian', 'addNum', 'findMedian', 'addNum', 'findMedian', 'addNum', 'findMedian'],
          [[], [9], [], [7], [], [5], [], [3], []],
        ],
        expected: [null, null, 9, null, 8, null, 7, null, 6],
      },
      {
        name: 'median after every reading',
        args: [
          ['MedianFinder', 'addNum', 'findMedian', 'addNum', 'findMedian', 'addNum', 'findMedian', 'addNum', 'findMedian'],
          [[], [41], [], [-7], [], [15], [], [0], []],
        ],
        expected: [null, null, 41, null, 17, null, 15, null, 7.5],
      },
    ],
    hints: [
      'Keeping a sorted list works but inserting costs O(n). The median only needs the middle, so you do not need full order.',
      'Split the readings into a smaller half and a larger half. A max-heap holds the smaller half and a min-heap holds the larger, so both middle candidates sit at the tops.',
      'Keep the sizes equal, or with one extra in the smaller half. Python only has a min-heap, so store negated numbers for the max-heap.',
    ],
  },
};

export default problem;
