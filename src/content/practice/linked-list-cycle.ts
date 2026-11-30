// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain, with the cycleList value type.
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'linked-list-cycle',
  source: { leetcode: 141, title: 'Linked List Cycle' },
  title: 'Linked List Cycle',
  difficulty: 'easy',
  category: 'Linked List',
  pattern: 'Fast and slow pointers',
  problem: {
    statement: [
      'A train of linked carriages starts at `head`. Normally the last carriage has no `next`, but a coupling fault may have hooked it back onto an earlier carriage, so the train loops forever.',
      'Return `true` if following `next` from `head` ever comes back to a node you already passed, and `false` if it reaches the end.',
      'In the examples, `pos` is the index the tail links back to, or `-1` for no loop. Only `head` is passed to your function.',
    ],
    examples: [
      { input: 'head = [5, 8, 2, 7], pos = 2', output: 'true', note: 'The node holding 7 links back to the node holding 2.' },
      { input: 'head = [4, 6], pos = -1', output: 'false' },
    ],
    constraints: ['0 <= number of nodes <= 10000', '-100000 <= Node.val <= 100000', 'pos is -1 or a valid index'],
  },
  challenge: {
    entry: { python: 'has_cycle', typescript: 'hasCycle' },
    params: [{ name: 'head', type: 'cycleList' }],
    returns: 'json',
    starter: {
      python: `def has_cycle(head: Optional[ListNode]) -> bool:
    # Return True if the list loops back on itself.
    return False
`,
      typescript: `function hasCycle(head: ListNode | null): boolean {
  // Return true if the list loops back on itself.
  return false;
}
`,
    },
    solution: {
      python: `def has_cycle(head: Optional[ListNode]) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False
`,
      typescript: `function hasCycle(head: ListNode | null): boolean {
  let slow = head;
  let fast = head;
  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}
`,
    },
    tests: [
      { name: 'worked example', args: [{ values: [5, 8, 2, 7], pos: 2 }], expected: true },
      { name: 'no loop', args: [{ values: [4, 6], pos: -1 }], expected: false },
      { name: 'empty list', args: [{ values: [], pos: -1 }], expected: false },
      { name: 'one node pointing at itself', args: [{ values: [9], pos: 0 }], expected: true },
      { name: 'tail back to the head', args: [{ values: [1, 2, 3, 4, 5], pos: 0 }], expected: true },
      { name: 'repeated values but no loop', args: [{ values: [3, 3, 3, 3], pos: -1 }], expected: false },
      { name: 'long tail before the loop', args: [{ values: [10, 20, 30, 40, 50, 60, 70], pos: 5 }], expected: true },
    ],
    hints: [
      'Remembering values is not enough, because different nodes can hold the same value. Remember the nodes themselves.',
      'For O(1) memory, move one pointer one step and another two steps at a time. If there is a loop, the fast one laps the slow one and they meet.',
    ],
  },
};

export default problem;
