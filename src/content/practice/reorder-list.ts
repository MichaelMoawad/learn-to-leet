// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: inPlace (the mutated list is judged).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'reorder-list',
  source: { leetcode: 143, title: 'Reorder List' },
  title: 'Reorder List',
  difficulty: 'medium',
  category: 'Linked List',
  pattern: 'Split, reverse, interleave',
  problem: {
    statement: [
      'A row of dancers is stored as a singly linked list starting at `head`, in order `L0, L1, L2, ..., Ln`. Rearrange them so the order becomes `L0, Ln, L1, Ln-1, L2, Ln-2, ...`, alternating from the front and the back.',
      'Relink the existing nodes; do not change the values stored in them. Your function returns nothing, and the tests read the list from `head` after it finishes.',
    ],
    examples: [
      { input: 'head = [1, 2, 3, 4, 5, 6]', output: '[1, 6, 2, 5, 3, 4]' },
      { input: 'head = [7, 8, 9]', output: '[7, 9, 8]' },
    ],
    constraints: ['1 <= list length <= 50000', '1 <= node value <= 1000'],
  },
  challenge: {
    entry: { python: 'reorder_list', typescript: 'reorderList' },
    params: [{ name: 'head', type: 'linkedList' }],
    returns: 'linkedList',
    inPlace: 0,
    starter: {
      python: `def reorder_list(head: Optional[ListNode]) -> None:
    # Reorder the list in place: first, last, second, second to last, ...
    pass
`,
      typescript: `function reorderList(head: ListNode | null): void {
  // Reorder the list in place: first, last, second, second to last, ...
}
`,
    },
    solution: {
      python: `def reorder_list(head: Optional[ListNode]) -> None:
    if not head or not head.next:
        return
    # Find the middle, then cut the list in two.
    slow, fast = head, head
    while fast.next and fast.next.next:
        slow = slow.next
        fast = fast.next.next
    second = slow.next
    slow.next = None
    # Reverse the second half.
    prev = None
    while second:
        nxt = second.next
        second.next = prev
        prev = second
        second = nxt
    # Interleave the first half with the reversed second half.
    first, second = head, prev
    while second:
        a, b = first.next, second.next
        first.next = second
        second.next = a
        first, second = a, b
`,
      typescript: `function reorderList(head: ListNode | null): void {
  if (!head || !head.next) return;
  // Find the middle, then cut the list in two.
  let slow: ListNode = head;
  let fast: ListNode = head;
  while (fast.next && fast.next.next) {
    slow = slow.next as ListNode;
    fast = fast.next.next;
  }
  let second: ListNode | null = slow.next;
  slow.next = null;
  // Reverse the second half.
  let prev: ListNode | null = null;
  while (second) {
    const nxt: ListNode | null = second.next;
    second.next = prev;
    prev = second;
    second = nxt;
  }
  // Interleave the first half with the reversed second half.
  let first: ListNode | null = head;
  second = prev;
  while (second) {
    const a: ListNode | null = (first as ListNode).next;
    const b: ListNode | null = second.next;
    (first as ListNode).next = second;
    second.next = a;
    first = a;
    second = b;
  }
}
`,
    },
    tests: [
      { name: 'worked example', args: [[1, 2, 3, 4, 5, 6]], expected: [1, 6, 2, 5, 3, 4] },
      { name: 'three nodes', args: [[7, 8, 9]], expected: [7, 9, 8] },
      { name: 'one node', args: [[4]], expected: [4] },
      { name: 'two nodes', args: [[3, 5]], expected: [3, 5] },
      { name: 'odd length', args: [[1, 2, 3, 4, 5]], expected: [1, 5, 2, 4, 3] },
      { name: 'duplicate values', args: [[2, 2, 9, 9]], expected: [2, 9, 2, 9] },
      { name: 'eight nodes', args: [[10, 20, 30, 40, 50, 60, 70, 80]], expected: [10, 80, 20, 70, 30, 60, 40, 50] },
    ],
    hints: [
      'The back half has to be read from the end toward the middle, but a singly linked list only goes forward. What can you do to that half?',
      'Find the middle with slow and fast pointers, cut the list there, and reverse the second half.',
      'Weave the two halves together one node at a time, saving each next pointer before you overwrite it. Remember to end the first half with null.',
    ],
  },
};

export default problem;
