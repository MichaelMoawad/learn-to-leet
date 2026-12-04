// The quiz workspace: scoring (src/interview/quiz/score.ts) and the check-content rules for quiz
// workspaces and selfCheck (scripts/content-rules.ts), on the sample and on broken copies of it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { InterviewDrill, QuizWorkspace } from '../../src/content/interview-schema';
import quiz from '../../src/content/interview/drills/quiz-js-gotchas';
import bug from '../../src/content/interview/drills/shipped-a-bug';
import { checkInterviewItem, checkSelfCheck } from '../../scripts/content-rules';
import { formatScore, isBetter, passes, scoreRun } from '../../src/interview/quiz/score';
import { kindGroup, kindLabel } from '../../src/content/interview';

const source = readFileSync(new URL('../../src/content/interview/drills/quiz-js-gotchas.ts', import.meta.url), 'utf8');
const check = (d: InterviewDrill, src = '') => checkInterviewItem(d, d.slug, 'drill', src);
const withQuiz = (edit: (ws: QuizWorkspace) => void): InterviewDrill => {
  const d = structuredClone(quiz);
  if (d.workspace.kind !== 'quiz') throw new Error('sample changed');
  edit(d.workspace);
  return d;
};

describe('scoring', () => {
  it('counts right answers, and takes a quarter off per wrong one with negative marking', () => {
    const results = ['right', 'right', 'right', 'wrong', 'wrong', 'skipped'] as const;
    expect(scoreRun([...results], false)).toMatchObject({ correct: 3, wrong: 2, skipped: 1, score: 3, percent: 50 });
    expect(scoreRun([...results], true).score).toBe(2.5);
    expect(scoreRun(['wrong', 'wrong'], true).score).toBe(-0.5);
  });

  it('passes on the share of right answers, never on the marked score', () => {
    const run = scoreRun([...Array(7).fill('right'), 'wrong', 'wrong', 'wrong'], true);
    expect(run.score).toBe(6.25);
    expect(passes(run, 70)).toBe(true);
    expect(passes(scoreRun([...Array(6).fill('right'), ...Array(4).fill('skipped')], false), 70)).toBe(false);
  });

  it('ranks runs by right answers, then score', () => {
    const a = scoreRun(['right', 'wrong'], true);
    const b = scoreRun(['right', 'skipped'], true);
    expect(isBetter(b, a)).toBe(true);
    expect(isBetter(a, b)).toBe(false);
    expect(isBetter(a, undefined)).toBe(true);
    expect(isBetter(scoreRun(['right', 'right'], true), b)).toBe(true);
  });

  it('formats scores without float noise', () => {
    expect(formatScore(7.5)).toBe('7.5');
    expect(formatScore(7)).toBe('7');
    expect(formatScore(-0.75)).toBe('-0.75');
  });
});

describe('quiz kind on the hub', () => {
  it('has its own filter group and label', () => {
    expect(kindGroup.quiz).toBe('quiz');
    expect(kindLabel.quiz).toBe('Quiz');
  });
});

describe('quiz workspace rules', () => {
  it('the sample passes every rule', () => {
    expect(check(quiz, source)).toEqual([]);
  });

  it('a drill needs exactly 10 questions', () => {
    expect(check(withQuiz((ws) => ws.questions.pop()))).toContain('workspace: 9 questions, needs exactly 10');
  });

  it('options: 2 to 5, unique, plain text, answer in range', () => {
    const out = check(
      withQuiz((ws) => {
        ws.questions[0].options = ['only one'];
        ws.questions[1].options = ['a', 'b', 'c', 'd', 'e', 'f'];
        ws.questions[2].options = ['same', 'same'];
        ws.questions[3].options = ['`code`', '**bold**', 'plain'];
        ws.questions[4].answer = 4;
      }),
    );
    expect(out).toContain('workspace: question 1 has 1 options, needs 2 to 5');
    expect(out).toContain('workspace: question 2 has 6 options, needs 2 to 5');
    expect(out).toContain('workspace: question 3 options repeat');
    expect(out).toContain('workspace: question 4 option 1 "`code`" must be plain text, no Markdown');
    expect(out).toContain('workspace: question 4 option 2 "**bold**" must be plain text, no Markdown');
    expect(out).toContain('workspace: question 5 answer 4 is not an option index');
  });

  it('explain 15 to 60 words, minutes 5 to 30, pass mark 50 to 100', () => {
    const out = check(
      withQuiz((ws) => {
        ws.questions[0].explain = 'Too short.';
        ws.questions[1].explain = 'word '.repeat(61).trim();
        ws.minutes = 40;
        ws.passPercent = 30;
      }),
    );
    expect(out).toContain('workspace: question 1 explain has 2 words, needs 15 to 60');
    expect(out).toContain('workspace: question 2 explain has 61 words, needs 15 to 60');
    expect(out).toContain('workspace: minutes 40 must be whole minutes, 5 to 30');
    expect(out).toContain('workspace: passPercent 30 must be a whole number, 50 to 100');
  });

  it('verify logs needs code', () => {
    expect(check(withQuiz((ws) => delete ws.questions[0].code))).toContain('workspace: question 1 verify "logs" needs code');
  });

  it('applies the copy rules to quiz files', () => {
    const out = check(quiz, `${source}\n// Leetify asked this at Google \u2014 twice`);
    expect(out.some((m) => m.includes('em dash'))).toBe(true);
    expect(out.some((m) => m.includes('"Leetify"'))).toBe(true);
    expect(out.some((m) => m.includes('names "Google"'))).toBe(true);
  });
});

describe('selfCheck rules', () => {
  it('is required on every item of react-js-fundamentals', () => {
    const d = structuredClone(quiz);
    delete d.selfCheck;
    expect(check(d)).toContain('selfCheck is required in module "react-js-fundamentals"');
  });

  it('needs 4 to 8 points and 3 to 5 follow-ups', () => {
    const out: string[] = [];
    checkSelfCheck({ ...quiz, selfCheck: { points: ['I can one.', 'I can two.'], followUps: ['a?', 'b?', 'c?', 'd?', 'e?', 'f?'] } }, out);
    expect(out).toEqual(['selfCheck: 2 points, needs 4 to 8', 'selfCheck: 6 follow-ups, needs 3 to 5']);
  });

  it('is optional elsewhere, and not allowed on design or story workspaces', () => {
    expect(check(bug).filter((m) => m.startsWith('selfCheck'))).toEqual([]);
    const out = check({ ...bug, selfCheck: quiz.selfCheck });
    expect(out).toContain('selfCheck: a story workspace has its own rubric and follow-ups, drop selfCheck');
  });
});
