// Scoring for the timed quiz workspace (SPEC 10.3). Pure, so the unit tests can pin the rule.
// Each question ends right, wrong or skipped. With negative marking a right answer is +1, a wrong
// one -0.25 and a skip 0; without it the score is the number right. Passing never depends on the
// marking: a run passes when the share of questions answered correctly reaches `passPercent`.

export type QuestionResult = 'right' | 'wrong' | 'skipped';

export const WRONG_PENALTY = 0.25;

export interface RunScore {
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** correct - 0.25 * wrong with negative marking, else correct. May go below zero. */
  score: number;
  /** Questions answered correctly, as a whole percentage of the set. */
  percent: number;
  negative: boolean;
}

export function scoreRun(results: QuestionResult[], negative: boolean): RunScore {
  const count = (r: QuestionResult) => results.filter((x) => x === r).length;
  const correct = count('right');
  const wrong = count('wrong');
  const total = results.length;
  return {
    total,
    correct,
    wrong,
    skipped: total - correct - wrong,
    score: negative ? correct - WRONG_PENALTY * wrong : correct,
    percent: total ? Math.round((correct / total) * 100) : 0,
    negative,
  };
}

/** Exact, so 7 of 10 passes a 70 percent mark. */
export const passes = (s: Pick<RunScore, 'correct' | 'total'>, passPercent: number) => s.total > 0 && s.correct * 100 >= passPercent * s.total;

/** True when `next` beats `best`: more right answers, then the higher score. */
export function isBetter(next: RunScore, best: RunScore | undefined): boolean {
  if (!best) return true;
  if (next.correct !== best.correct) return next.correct > best.correct;
  return next.score > best.score;
}

/** 7.5 stays 7.5, 7 stays 7, -0.75 reads "-0.75". */
export const formatScore = (n: number) => String(Math.round(n * 100) / 100);
