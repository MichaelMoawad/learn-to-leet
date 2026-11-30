// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'merge-two-sorted-lists',
  source: { leetcode: 21, title: 'Merge Two Sorted Lists' },
  title: 'Merge Two Sorted Lists',
  difficulty: 'easy',
  category: 'Linked List',
  pattern: 'Dummy head, two pointers',
  problem: {
    statement: [
      'Two checkout queues each hold customers ordered by ticket number, lowest first, stored as singly linked lists `list1` and `list2`.',
      'Splice the two lists into one list that is also in ascending order, and return its head. Build it by relinking the existing nodes rather than creating new ones. Either list may be empty.',
    ],
    examples: [
      { input: 'list1 = [2, 5, 9], list2 = [3, 4, 10]', output: '[2, 3, 4, 5, 9, 10]' },
      { input: 'list1 = [], list2 = [7]', output: '[7]' },
    ],
    constraints: ['0 <= length of each list <= 50', '-100 <= node value <= 100', 'Both lists are sorted in ascending order'],
  },
  challenge: {
    entry: { python: 'merge_two_lists', typescript: 'mergeTwoLists' },
    params: [
      { name: 'list1', type: 'linkedList' },
      { name: 'list2', type: 'linkedList' },
    ],
    returns: 'linkedList',
    starter: {
      python: `def merge_two_lists(list1: Optional[ListNode], list2: Optional[ListNode]) -> Optional[ListNode]:
    # Return the head of one sorted list holding every node.
    return None
`,
      typescript: `function mergeTwoLists(list1: ListNode | null, list2: ListNode | null): ListNode | null {
  // Return the head of one sorted list holding every node.
  return null;
}
`,
    },
    solution: {
      python: `def merge_two_lists(list1: Optional[ListNode], list2: Optional[ListNode]) -> Optional[ListNode]:
    dummy = tail = ListNode()
    while list1 and list2:
        if list1.val <= list2.val:
            tail.next = list1
            list1 = list1.next
        else:
            tail.next = list2
            list2 = list2.next
        tail = tail.next
    # At most one list still has nodes, and they are already sorted.
    tail.next = list1 or list2
    return dummy.next
`,
      typescript: `function mergeTwoLists(list1: ListNode | null, list2: ListNode | null): ListNode | null {
  const dummy = new ListNode();
  let tail = dummy;
  while (list1 && list2) {
    if ((list1.val as number) <= (list2.val as number)) {
      tail.next = list1;
      list1 = list1.next;
    } else {
      tail.next = list2;
      list2 = list2.next;
    }
    tail = tail.next;
  }
  // At most one list still has nodes, and they are already sorted.
  tail.next = list1 ?? list2;
  return dummy.next;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[2, 5, 9], [3, 4, 10]], expected: [2, 3, 4, 5, 9, 10] },
      { name: 'one list empty', args: [[], [7]], expected: [7] },
      { name: 'both empty', args: [[], []], expected: [] },
      { name: 'first list is empty', args: [[], [1, 2, 3]], expected: [1, 2, 3] },
      { name: 'one list entirely smaller', args: [[1, 2, 3], [8, 9]], expected: [1, 2, 3, 8, 9] },
      { name: 'duplicates across lists', args: [[1, 4, 4], [4, 4, 6]], expected: [1, 4, 4, 4, 4, 6] },
      { name: 'negatives', args: [[-9, -3, 0], [-5, -3, 2]], expected: [-9, -5, -3, -3, 0, 2] },
      { name: 'leftover tail of the longer list', args: [[5], [1, 2, 3, 4, 6, 7]], expected: [1, 2, 3, 4, 5, 6, 7] },
    ],
    hints: [
      'At each step only the two front nodes matter. Take the smaller one and move that list forward.',
      'Start with a dummy node and keep a tail pointer, so you never special-case the first node.',
      'When one list runs out, point the tail at whatever remains of the other. No more loop needed.',
    ],
  },
};

export default problem;
