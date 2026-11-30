// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'coin-change',
  source: { leetcode: 322, title: 'Coin Change' },
  title: 'Coin Change',
  difficulty: 'medium',
  category: 'Dynamic Programming',
  pattern: 'Bottom-up DP table',
  problem: {
    statement: [
      'A vending machine accepts postage stamps of several values and you can use as many stamps of each value as you like.',
      'Given a list `coins` of stamp values and a target `amount`, return the fewest stamps that add up to exactly `amount`. If no combination can make that amount, return `-1`.',
      'An amount of `0` needs no stamps.',
    ],
    examples: [
      { input: 'coins = [3, 7], amount = 17', output: '3', note: '7 + 7 + 3.' },
      { input: 'coins = [4, 6], amount = 9', output: '-1', note: 'Every combination is even.' },
    ],
    constraints: ['1 <= coins.length <= 12', '1 <= coins[i] <= 10000', 'All coin values are distinct.', '0 <= amount <= 10000'],
  },
  challenge: {
    entry: { python: 'coin_change', typescript: 'coinChange' },
    params: [
      { name: 'coins', type: 'json' },
      { name: 'amount', type: 'json' },
    ],
    returns: 'json',
    starter: {
      python: `def coin_change(coins: list[int], amount: int) -> int:
    # Return the fewest coins that sum to amount, or -1 if impossible.
    pass
`,
      typescript: `function coinChange(coins: number[], amount: number): number {
  // Return the fewest coins that sum to amount, or -1 if impossible.
  return -2;
}
`,
    },
    solution: {
      python: `def coin_change(coins: list[int], amount: int) -> int:
    inf = amount + 1
    best = [0] + [inf] * amount
    for total in range(1, amount + 1):
        for coin in coins:
            if coin <= total:
                best[total] = min(best[total], best[total - coin] + 1)
    return best[amount] if best[amount] != inf else -1
`,
      typescript: `function coinChange(coins: number[], amount: number): number {
  const inf = amount + 1;
  const best: number[] = new Array(amount + 1).fill(inf);
  best[0] = 0;
  for (let total = 1; total <= amount; total++) {
    for (const coin of coins) {
      if (coin <= total) {
        best[total] = Math.min(best[total], best[total - coin] + 1);
      }
    }
  }
  return best[amount] === inf ? -1 : best[amount];
}
`,
    },
    tests: [
      { name: 'worked example', args: [[3, 7], 17], expected: 3 },
      { name: 'impossible amount', args: [[4, 6], 9], expected: -1 },
      { name: 'zero amount', args: [[5], 0], expected: 0 },
      { name: 'exact single coin', args: [[5], 5], expected: 1 },
      { name: 'single coin cannot reach', args: [[5], 7], expected: -1 },
      { name: 'greedy takes too many', args: [[1, 6, 7], 12], expected: 2 },
      { name: 'several denominations', args: [[2, 5, 10], 27], expected: 4 },
      { name: 'coin larger than amount', args: [[2], 3], expected: -1 },
    ],
    hints: [
      'Picking the biggest coin first does not always win. Think about the best answer for every smaller amount instead.',
      'Let best[a] be the fewest coins for amount a. Then best[a] is one more than the smallest best[a - coin] over the coins that fit.',
      'Fill the table from 0 upward, using a large sentinel for unreachable amounts, and translate the sentinel to -1 at the end.',
    ],
  },
};

export default problem;
