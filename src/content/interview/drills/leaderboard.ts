// Drill with a CODE workspace: class design with follow-up requirements (SPEC 10.3).
// No em or en dashes anywhere.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'leaderboard',
  title: 'Live leaderboard',
  module: 'practical-coding',
  topic: 'Ranking with ties',
  difficulty: 'easy',
  minutes: 20,
  problem: {
    statement: [
      'A quiz game needs a live leaderboard. Write a class `Leaderboard`.',
      '`addScore(player, points)` adds points to a player\'s running total, creating the player on first use, and returns the new total. `top(k)` returns the best k players as an array of `{ player, score }`, highest score first. When two players have the same score, the one whose name comes first alphabetically goes first. `reset(player)` removes a player from the board, and a player who is added again later starts from zero.',
      'If k is larger than the number of players, return everyone. Asking about a player who is not on the board is not an error.',
    ],
    examples: [
      {
        input: 'addScore("mo", 50); addScore("ana", 80); addScore("mo", 40); top(2)',
        output: '[{ player: "mo", score: 90 }, { player: "ana", score: 80 }]',
      },
      {
        input: 'addScore("zed", 10); addScore("amy", 10); top(2)',
        output: '[{ player: "amy", score: 10 }, { player: "zed", score: 10 }]',
        note: 'Tied scores are ordered by name.',
      },
    ],
    constraints: ['Points are whole numbers and may be negative.', 'Player names are unique strings.'],
  },
  workspace: {
    kind: 'code',
    exports: ['Leaderboard'],
    starter: `type Entry = { player: string; score: number };

class Leaderboard {
  // Add points to the player's total (creating them at 0 first) and return the new total.
  addScore(player: string, points: number): number {
    // Replace this line with your version.
    return 0;
  }

  // The best k players, highest score first, ties ordered by name.
  top(k: number): Entry[] {
    return [];
  }

  // Take the player off the board.
  reset(player: string): void {}
}
`,
    solution: `type Entry = { player: string; score: number };

class Leaderboard {
  private scores = new Map<string, number>();

  addScore(player: string, points: number): number {
    const total = (this.scores.get(player) ?? 0) + points;
    this.scores.set(player, total);
    return total;
  }

  // Sorting on every call is fine at this size. A sorted structure or heap is the follow-up if asked.
  top(k: number): Entry[] {
    return [...this.scores]
      .map(([player, score]) => ({ player, score }))
      .sort((a, b) => b.score - a.score || (a.player < b.player ? -1 : a.player > b.player ? 1 : 0))
      .slice(0, Math.max(0, k));
  }

  reset(player: string): void {
    this.scores.delete(player);
  }

  // Standard competition ranking: one more than the number of players strictly ahead.
  rank(player: string): number | null {
    const mine = this.scores.get(player);
    if (mine === undefined) return null;
    let ahead = 0;
    for (const score of this.scores.values()) if (score > mine) ahead += 1;
    return ahead + 1;
  }
}
`,
    parts: [
      {
        title: 'Scores, top k and reset',
        brief: [
          'Build `Leaderboard` with `addScore`, `top(k)` and `reset(player)` as described. Totals accumulate, `top` is ordered by score then by name, `top(0)` is empty, and the returned array is yours to hand out, so changing it must not change the board.',
        ],
        tests: [
          {
            name: 'scores add up and addScore returns the total',
            code: `const board = new Leaderboard();
expect(board.addScore('ana', 30)).toBe(30);
expect(board.addScore('ana', 20)).toBe(50);`,
          },
          {
            name: 'top lists the best first',
            code: `const board = new Leaderboard();
board.addScore('mo', 50);
board.addScore('ana', 80);
board.addScore('kit', 65);
expect(board.top(3)).toEqual([
  { player: 'ana', score: 80 },
  { player: 'kit', score: 65 },
  { player: 'mo', score: 50 },
]);`,
          },
          {
            name: 'top returns only k players',
            code: `const board = new Leaderboard();
board.addScore('a', 1);
board.addScore('b', 2);
board.addScore('c', 3);
expect(board.top(2)).toEqual([
  { player: 'c', score: 3 },
  { player: 'b', score: 2 },
]);
expect(board.top(0)).toEqual([]);`,
          },
          {
            name: 'a k bigger than the board returns everyone',
            code: `const board = new Leaderboard();
board.addScore('a', 1);
board.addScore('b', 2);
expect(board.top(10)).toHaveLength(2);`,
          },
          {
            name: 'ties are ordered by name',
            code: `const board = new Leaderboard();
board.addScore('zed', 10);
board.addScore('amy', 10);
board.addScore('mia', 10);
expect(board.top(3).map((e) => e.player)).toEqual(['amy', 'mia', 'zed']);`,
          },
          {
            name: 'reset removes the player',
            code: `const board = new Leaderboard();
board.addScore('ana', 80);
board.addScore('mo', 50);
board.reset('ana');
expect(board.top(5)).toEqual([{ player: 'mo', score: 50 }]);`,
          },
          {
            name: 'a reset player starts again from zero',
            code: `const board = new Leaderboard();
board.addScore('ana', 80);
board.reset('ana');
expect(board.addScore('ana', 5)).toBe(5);`,
          },
          {
            name: 'changing the result does not change the board',
            code: `const board = new Leaderboard();
board.addScore('ana', 80);
const result = board.top(1);
result[0].score = 0;
result.pop();
expect(board.top(1)).toEqual([{ player: 'ana', score: 80 }]);
// Resetting someone who was never there is fine.
board.reset('nobody');`,
          },
        ],
      },
      {
        title: 'Rank with shared places',
        brief: [
          'Players want to see their own place. Add `rank(player)`: 1 for the best score. Players with equal scores share a rank, and the next rank skips ahead, so scores 100, 90, 90, 80 give ranks 1, 2, 2, 4. Return `null` for a player who is not on the board. It must follow later `addScore` and `reset` calls.',
        ],
        tests: [
          {
            name: 'the top score is rank 1',
            code: `const board = new Leaderboard();
board.addScore('ana', 80);
board.addScore('mo', 50);
expect(board.rank('ana')).toBe(1);
expect(board.rank('mo')).toBe(2);`,
          },
          {
            name: 'tied players share a rank and the next one skips',
            code: `const board = new Leaderboard();
board.addScore('a', 100);
board.addScore('b', 90);
board.addScore('c', 90);
board.addScore('d', 80);
expect(board.rank('a')).toBe(1);
expect(board.rank('b')).toBe(2);
expect(board.rank('c')).toBe(2);
// Two players are ahead of d, so d is fourth, not third.
expect(board.rank('d')).toBe(4);`,
          },
          {
            name: 'everyone tied is rank 1',
            code: `const board = new Leaderboard();
board.addScore('a', 7);
board.addScore('b', 7);
board.addScore('c', 7);
expect(board.rank('c')).toBe(1);`,
          },
          {
            name: 'an unknown player has no rank',
            code: `const board = new Leaderboard();
board.addScore('a', 7);
expect(board.rank('ghost')).toBeNull();`,
          },
          {
            name: 'rank follows new scores',
            code: `const board = new Leaderboard();
board.addScore('a', 10);
board.addScore('b', 5);
expect(board.rank('b')).toBe(2);
board.addScore('b', 20);
expect(board.rank('b')).toBe(1);
expect(board.rank('a')).toBe(2);`,
          },
          {
            name: 'rank follows reset',
            code: `const board = new Leaderboard();
board.addScore('a', 10);
board.addScore('b', 5);
board.reset('a');
expect(board.rank('b')).toBe(1);
expect(board.rank('a')).toBeNull();`,
          },
          {
            name: 'a score of zero or less still ranks',
            code: `const board = new Leaderboard();
board.addScore('a', 3);
board.addScore('b', 0);
board.addScore('c', -4);
expect(board.rank('b')).toBe(2);
expect(board.rank('c')).toBe(3);`,
          },
        ],
      },
    ],
    hints: [
      'A Map from player to total is enough for addScore and reset. For top, turn the entries into objects, sort them, and slice to k. Sort by score descending first, and break ties by comparing the names.',
      'Sorting a copy keeps the board safe from callers: build fresh objects each time instead of returning the stored ones.',
      'For rank, you do not need a full sort. Count the players whose score is strictly greater than this player\'s and add 1. Equal scores then share a rank, and the gap after a tie appears by itself.',
    ],
  },
};

export default drill;
