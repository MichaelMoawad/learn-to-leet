// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'meeting-rooms',
  source: { leetcode: 252, title: 'Meeting Rooms' },
  title: 'Meeting Rooms',
  difficulty: 'easy',
  category: 'Interval',
  pattern: 'Sort by start',
  problem: {
    statement: [
      'You are the only tutor at a small learning centre, and a list `sessions` holds the booked lessons as pairs `[start, end]`, in minutes after opening. The bookings are in no particular order.',
      'Return `true` if you can teach every lesson, meaning no two lessons overlap, and `false` otherwise. A lesson that ends at the exact minute another begins does not overlap it.',
    ],
    examples: [
      { input: 'sessions = [[50, 80], [10, 40], [90, 120]]', output: 'true', note: 'Sorted, each lesson ends before the next starts.' },
      { input: 'sessions = [[0, 45], [30, 60]]', output: 'false' },
    ],
    constraints: ['0 <= sessions.length <= 10000', 'sessions[i].length == 2', '0 <= start < end <= 1000000'],
  },
  challenge: {
    entry: { python: 'can_attend_meetings', typescript: 'canAttendMeetings' },
    params: [{ name: 'sessions', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def can_attend_meetings(sessions: list[list[int]]) -> bool:
    # Return True if no two sessions overlap.
    return False
`,
      typescript: `function canAttendMeetings(sessions: number[][]): boolean {
  // Return true if no two sessions overlap.
  return false;
}
`,
    },
    solution: {
      python: `def can_attend_meetings(sessions: list[list[int]]) -> bool:
    ordered = sorted(sessions)
    # After sorting, only neighbours can overlap.
    for i in range(1, len(ordered)):
        if ordered[i][0] < ordered[i - 1][1]:
            return False
    return True
`,
      typescript: `function canAttendMeetings(sessions: number[][]): boolean {
  const ordered = [...sessions].sort((a, b) => a[0] - b[0]);
  // After sorting, only neighbours can overlap.
  for (let i = 1; i < ordered.length; i++) {
    if (ordered[i][0] < ordered[i - 1][1]) return false;
  }
  return true;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[[50, 80], [10, 40], [90, 120]]], expected: true },
      { name: 'overlap', args: [[[0, 45], [30, 60]]], expected: false },
      { name: 'no lessons', args: [[]], expected: true },
      { name: 'one lesson', args: [[[5, 15]]], expected: true },
      { name: 'back to back is fine', args: [[[0, 10], [10, 20], [20, 30]]], expected: true },
      { name: 'overlap hides in unsorted order', args: [[[30, 40], [0, 10], [35, 50], [15, 20]]], expected: false },
      { name: 'one long lesson covers another', args: [[[0, 100], [20, 30]]], expected: false },
    ],
    hints: [
      'Comparing every pair works but is slow. Would the problem be easier if the lessons were in order?',
      'Sort by start time. Then a clash can only happen between a lesson and the one right after it.',
      'Compare the next start with the previous end. Equal values are not a clash.',
    ],
  },
};

export default problem;
