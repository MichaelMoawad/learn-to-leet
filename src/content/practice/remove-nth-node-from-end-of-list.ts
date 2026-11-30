// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'remove-nth-node-from-end-of-list',
  source: { leetcode: 19, title: 'Remove Nth Node From End of List' },
  title: 'Remove Nth Node From End of List',
  difficulty: 'medium',
  category: 'Linked List',
  pattern: 'Two pointers, fixed gap',
  problem: {
    statement: [
      'A playlist is stored as a singly linked list starting at `head`. A listener wants to drop the track that sits `n` places from the end, where `n = 1` means the very last track.',
      'Remove that node and return the head of the updated list. Try to do it in a single pass over the list.',
    ],
    examples: [
      { input: 'head = [10, 20, 30, 40, 50], n = 2', output: '[10, 20, 30, 50]', note: 'The second node from the end holds 40.' },
      { input: 'head = [8], n = 1', output: '[]' },
    ],
    constraints: ['1 <= list length <= 30', '0 <= node value <= 100', '1 <= n <= list length'],
  },
  challenge: {
    entry: { python: 'remove_nth_from_end', typescript: 'removeNthFromEnd' },
    params: [
      { name: 'head', type: 'linkedList' },
      { name: 'n', type: 'json' },
    ],
    returns: 'linkedList',
    starter: {
      python: `def remove_nth_from_end(head: Optional[ListNode], n: int) -> Optional[ListNode]:
    # Remove the nth node from the end and return the head.
    return head
`,
      typescript: `function removeNthFromEnd(head: ListNode | null, n: number): ListNode | null {
  // Remove the nth node from the end and return the head.
  return head;
}
`,
    },
    solution: {
      python: `def remove_nth_from_end(head: Optional[ListNode], n: int) -> Optional[ListNode]:
    dummy = ListNode(0, head)
    fast = slow = dummy
    # Open a gap of n nodes between the two pointers.
    for _ in range(n):
        fast = fast.next
    while fast.next:
        fast = fast.next
        slow = slow.next
    # slow sits just before the node to remove.
    slow.next = slow.next.next
    return dummy.next
`,
      typescript: `function removeNthFromEnd(head: ListNode | null, n: number): ListNode | null {
  const dummy = new ListNode(0, head);
  let fast: ListNode = dummy;
  let slow: ListNode = dummy;
  // Open a gap of n nodes between the two pointers.
  for (let i = 0; i < n; i++) fast = fast.next as ListNode;
  while (fast.next) {
    fast = fast.next;
    slow = slow.next as ListNode;
  }
  // slow sits just before the node to remove.
  slow.next = (slow.next as ListNode).next;
  return dummy.next;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[10, 20, 30, 40, 50], 2], expected: [10, 20, 30, 50] },
      { name: 'single node', args: [[8], 1], expected: [] },
      { name: 'remove the last node', args: [[1, 2, 3], 1], expected: [1, 2] },
      { name: 'remove the head', args: [[4, 5, 6], 3], expected: [5, 6] },
      { name: 'two nodes, remove the first', args: [[7, 9], 2], expected: [9] },
      { name: 'duplicate values, remove by position', args: [[3, 3, 3, 3], 2], expected: [3, 3, 3] },
      { name: 'longer list, near the end', args: [[1, 2, 3, 4, 5, 6, 7, 8], 3], expected: [1, 2, 3, 4, 5, 7, 8] },
    ],
    hints: [
      'Counting the length first works in two passes. Can two pointers find the spot in one?',
      'Move one pointer n steps ahead, then move both together. When the front one reaches the end, the back one is at the right place.',
      'Stop the back pointer one node before the target so you can relink around it. A dummy head covers the case where the head is removed.',
    ],
  },
};

export default problem;
