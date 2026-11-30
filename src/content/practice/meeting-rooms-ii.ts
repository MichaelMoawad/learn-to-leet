// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'meeting-rooms-ii',
  source: { leetcode: 253, title: 'Meeting Rooms II' },
  title: 'Meeting Rooms II',
  difficulty: 'medium',
  category: 'Interval',
  pattern: 'Sorted starts and ends',
  problem: {
    statement: [
      'A rehearsal studio takes bookings for its practice rooms. Each booking is a pair `[start, end]` in the list `bookings`, in minutes since the doors opened, and one room hosts one band at a time.',
      'Return the smallest number of rooms the studio needs so every booking gets a room. A band may enter a room at the exact minute the previous band leaves it.',
    ],
    examples: [
      { input: 'bookings = [[0, 60], [30, 90], [60, 120]]', output: '2', note: 'The first two overlap. The third can reuse the first room.' },
      { input: 'bookings = [[5, 10], [10, 15]]', output: '1' },
    ],
    constraints: ['1 <= bookings.length <= 100000', 'bookings[i].length == 2', '0 <= start < end <= 1000000'],
  },
  challenge: {
    entry: { python: 'min_meeting_rooms', typescript: 'minMeetingRooms' },
    params: [{ name: 'bookings', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def min_meeting_rooms(bookings: list[list[int]]) -> int:
    # Return the fewest rooms that fit every booking.
    return 0
`,
      typescript: `function minMeetingRooms(bookings: number[][]): number {
  // Return the fewest rooms that fit every booking.
  return 0;
}
`,
    },
    solution: {
      python: `def min_meeting_rooms(bookings: list[list[int]]) -> int:
    starts = sorted(b[0] for b in bookings)
    ends = sorted(b[1] for b in bookings)
    rooms = best = 0
    e = 0
    for s in starts:
        # Free every room whose band has left by this start.
        while ends[e] <= s:
            e += 1
            rooms -= 1
        rooms += 1
        best = max(best, rooms)
    return best
`,
      typescript: `function minMeetingRooms(bookings: number[][]): number {
  const starts = bookings.map((b) => b[0]).sort((a, b) => a - b);
  const ends = bookings.map((b) => b[1]).sort((a, b) => a - b);
  let rooms = 0;
  let best = 0;
  let e = 0;
  for (const s of starts) {
    // Free every room whose band has left by this start.
    while (ends[e] <= s) {
      e++;
      rooms--;
    }
    rooms++;
    best = Math.max(best, rooms);
  }
  return best;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[0, 60], [30, 90], [60, 120]]], expected: 2 },
      { name: 'touching reuses the room', args: [[[5, 10], [10, 15]]], expected: 1 },
      { name: 'one booking', args: [[[3, 4]]], expected: 1 },
      { name: 'all at once', args: [[[0, 10], [0, 10], [0, 10], [0, 10]]], expected: 4 },
      { name: 'back to back chain', args: [[[0, 5], [5, 10], [10, 15], [15, 20]]], expected: 1 },
      { name: 'unsorted input', args: [[[40, 50], [0, 20], [10, 45], [15, 30]]], expected: 3 },
      { name: 'one long booking among short ones', args: [[[0, 100], [10, 20], [30, 40], [50, 60]]], expected: 2 },
      { name: 'later ends first', args: [[[1, 100], [2, 3], [4, 5], [6, 7], [8, 9]]], expected: 2 },
    ],
    hints: [
      'At any moment, the rooms in use equal the bookings that have started but not yet ended. The answer is the peak of that count.',
      'Sort the starts and the ends separately. Walk the starts, and before counting a new one, release every end that is at or before it.',
      'A min-heap of end times also works: reuse the room that frees up first, or open a new one.',
    ],
  },
};

export default problem;
