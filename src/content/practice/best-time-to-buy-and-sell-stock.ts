// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: plain (judged on the return value).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'best-time-to-buy-and-sell-stock',
  source: { leetcode: 121, title: 'Best Time to Buy and Sell Stock' },
  title: 'Best Time to Buy and Sell Stock',
  difficulty: 'easy',
  category: 'Array',
  pattern: 'Running minimum',
  problem: {
    statement: [
      'A vintage guitar shop lists the resale price of one particular model each day, in order. You may buy one guitar on a single day and sell it on a later day.',
      'Given the list `prices`, where `prices[i]` is the price on day `i`, return the largest profit you can make. If no sale can make money, return `0`.',
    ],
    examples: [
      { input: 'prices = [9, 4, 6, 11]', output: '7', note: 'Buy at 4, sell at 11.' },
      { input: 'prices = [8, 6, 5, 2]', output: '0', note: 'Prices only fall, so do not trade.' },
    ],
    constraints: ['1 <= prices.length <= 100000', '0 <= prices[i] <= 10000'],
  },
  challenge: {
    entry: { python: 'max_profit', typescript: 'maxProfit' },
    params: [{ name: 'prices', type: 'json' }],
    returns: 'json',
    starter: {
      python: `def max_profit(prices: list[int]) -> int:
    # Return the best profit from one buy followed by one later sell, or 0.
    pass
`,
      typescript: `function maxProfit(prices: number[]): number {
  // Return the best profit from one buy followed by one later sell, or 0.
  return -1;
}
`,
    },
    solution: {
      python: `def max_profit(prices: list[int]) -> int:
    lowest = prices[0]
    best = 0
    for price in prices:
        lowest = min(lowest, price)
        best = max(best, price - lowest)
    return best
`,
      typescript: `function maxProfit(prices: number[]): number {
  let lowest = prices[0];
  let best = 0;
  for (const price of prices) {
    lowest = Math.min(lowest, price);
    best = Math.max(best, price - lowest);
  }
  return best;
}
`,
    },
    tests: [
      { name: 'worked example', args: [[9, 4, 6, 11]], expected: 7 },
      { name: 'prices only fall', args: [[8, 6, 5, 2]], expected: 0 },
      { name: 'single day', args: [[5]], expected: 0 },
      { name: 'flat prices', args: [[3, 3, 3]], expected: 0 },
      { name: 'global low comes too late', args: [[10, 14, 12, 1, 3]], expected: 4 },
      { name: 'best sale is not the highest price after the lowest', args: [[2, 9, 1, 5, 4, 8]], expected: 7 },
      { name: 'two days rising', args: [[1, 100]], expected: 99 },
    ],
    hints: [
      'For each day, ask: if I sell today, what is the best day I could have bought on?',
      'The best buy day for a sale today is the cheapest price seen so far. Track it as you scan.',
      'Update the best profit before or after updating the lowest price, but never sell before you buy.',
    ],
  },
};

export default problem;
