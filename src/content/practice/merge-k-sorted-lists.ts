// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain, with the linkedListArray value type.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'merge-k-sorted-lists',
  source: { leetcode: 23, title: 'Merge k Sorted Lists' },
  title: 'Merge k Sorted Lists',
  difficulty: 'hard',
  category: 'Linked List',
  pattern: 'Min heap',
  problem: {
    statement: [
      'Several checkout queues each hold a linked list of receipt numbers, already sorted from smallest to largest.',
      'Given the array `lists` of list heads (any of them may be empty), join all the nodes into one sorted linked list and return its head.',
    ],
    examples: [
      { input: 'lists = [[2, 6, 9], [1, 7], [3, 4, 8]]', output: '[1, 2, 3, 4, 6, 7, 8, 9]' },
      { input: 'lists = [[], [5]]', output: '[5]' },
    ],
    constraints: ['0 <= lists.length <= 10000', '0 <= lists[i].length <= 500', '-10000 <= node values <= 10000', 'Each list is sorted in ascending order'],
  },
  challenge: {
    entry: { python: 'merge_k_lists', typescript: 'mergeKLists' },
    params: [{ name: 'lists', type: 'linkedListArray' }],
    returns: 'linkedList',
    starter: {
      python: `def merge_k_lists(lists: list[Optional[ListNode]]) -> Optional[ListNode]:
    # Return the head of one sorted list holding every node.
    return None
`,
      typescript: `function mergeKLists(lists: (ListNode | null)[]): ListNode | null {
  // Return the head of one sorted list holding every node.
  return null;
}
`,
    },
    solution: {
      python: `def merge_k_lists(lists: list[Optional[ListNode]]) -> Optional[ListNode]:
    # The index breaks ties, so the heap never compares two ListNodes.
    heap = [(head.val, i, head) for i, head in enumerate(lists) if head]
    heapq.heapify(heap)
    dummy = tail = ListNode()
    while heap:
        _, i, node = heapq.heappop(heap)
        tail.next = node
        tail = node
        if node.next:
            heapq.heappush(heap, (node.next.val, i, node.next))
    tail.next = None
    return dummy.next
`,
      typescript: `function mergeTwo(a: ListNode | null, b: ListNode | null): ListNode | null {
  const dummy = new ListNode();
  let tail = dummy;
  while (a && b) {
    if ((a.val as number) <= (b.val as number)) {
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a ?? b;
  return dummy.next;
}

function mergeKLists(lists: (ListNode | null)[]): ListNode | null {
  // Merge pairs until one list is left: O(n log k).
  let round = lists.slice();
  if (round.length === 0) return null;
  while (round.length > 1) {
    const next: (ListNode | null)[] = [];
    for (let i = 0; i < round.length; i += 2) next.push(mergeTwo(round[i], round[i + 1] ?? null));
    round = next;
  }
  return round[0];
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[2, 6, 9], [1, 7], [3, 4, 8]]], expected: [1, 2, 3, 4, 6, 7, 8, 9] },
      { name: 'an empty list beside a full one', args: [[[], [5]]], expected: [5] },
      { name: 'no lists', args: [[]], expected: [] },
      { name: 'only empty lists', args: [[[], [], []]], expected: [] },
      { name: 'one list', args: [[[1, 3, 5]]], expected: [1, 3, 5] },
      { name: 'equal values across lists', args: [[[1, 1], [1], [0, 1]]], expected: [0, 1, 1, 1, 1] },
      { name: 'negatives', args: [[[-8, -2], [-5, 0, 4], [-9]]], expected: [-9, -8, -5, -2, 0, 4] },
    ],
    hints: [
      'At every step the next node is the smallest head among all the lists. How can you find that quickly?',
      'Keep the current head of each list in a min heap. Pop the smallest, attach it, and push its `next`.',
      'Another route: merge the lists in pairs, like the last steps of merge sort, until one list is left.',
    ],
  },
};

export default problem;
