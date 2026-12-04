// check-content rules for the interview section and quizzes (SPEC 10.2), on the sample files and on
// broken copies of them.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { InterviewDrill, InterviewLesson, Quiz } from '../../src/content/interview-schema';
import type { RecapStep } from '../../src/content/schema';
import star from '../../src/content/interview/lessons/star-stories';
import kanban from '../../src/content/interview/drills/kanban-board-design';
import bug from '../../src/content/interview/drills/shipped-a-bug';
import { checkInterviewItem, checkInterviewManifest, checkQuiz, checkSourceCopy, checkStep, checkStructure, HASHMAP_KEY_MAX, HASHMAP_VALUE_MAX } from '../../scripts/content-rules';

const source = (dir: string, slug: string) => readFileSync(new URL(`../../src/content/interview/${dir}/${slug}.ts`, import.meta.url), 'utf8');
const clone = <T>(v: T): T => structuredClone(v);
const check = (item: InterviewLesson | InterviewDrill, src = '') => checkInterviewItem(item, item.slug, item.kind, src);

describe('interview samples', () => {
  it('pass every rule', () => {
    expect(checkInterviewItem(star, 'star-stories', 'lesson', source('lessons', 'star-stories'))).toEqual([]);
    expect(checkInterviewItem(kanban, 'kanban-board-design', 'drill', source('drills', 'kanban-board-design'))).toEqual([]);
    expect(checkInterviewItem(bug, 'shipped-a-bug', 'drill', source('drills', 'shipped-a-bug'))).toEqual([]);
  });
});

describe('manifest match', () => {
  it('needs the manifest title, module and workspace kind', () => {
    const d = clone(bug);
    d.title = 'Something else';
    d.module = 'design';
    const out = check(d);
    expect(out).toContain('title must be "You shipped something broken" (manifest)');
    expect(out).toContain('module must be "behavioural" (manifest)');
  });
  it('rejects a slug that is not in the manifest, or a file in the wrong folder', () => {
    expect(checkInterviewItem(bug, 'not-listed', 'drill', '')).toContain('slug "shipped-a-bug" does not match file name');
    expect(checkInterviewItem({ ...bug, slug: 'not-listed' }, 'not-listed', 'drill', '')[0]).toMatch(/not in the interview manifest/);
    expect(checkInterviewItem(bug, 'shipped-a-bug', 'lesson', '')).toContain('kind must be "lesson" for a file in lessons/');
  });
  it('checks the drill lesson reference', () => {
    expect(check({ ...bug, lesson: 'shipped-a-bug' })).toContain('lesson "shipped-a-bug" is not an interview lesson in the manifest');
  });
  it('flags stray files and lessons listed after drills', () => {
    const out = checkInterviewManifest({ lessons: ['star-stories.ts', 'shipped-a-bug.ts'], drills: ['ghost.ts'] });
    expect(out).toContain('lessons/shipped-a-bug.ts is not a lesson in the manifest');
    expect(out).toContain('drills/ghost.ts is not a drill in the manifest');
    expect(checkInterviewManifest({ lessons: ['star-stories.ts'], drills: ['shipped-a-bug.ts'] })).toEqual([]);
  });
});

describe('limits', () => {
  it('statement 30 to 200 words', () => {
    expect(check({ ...bug, problem: { ...bug.problem, statement: ['Too short.'] } })).toContain('problem statement has 2 words, needs 30 to 200');
  });
  it('story counts and word limits', () => {
    const d = clone(bug);
    if (d.workspace.kind !== 'story') throw new Error('sample changed');
    d.workspace.rubric = d.workspace.rubric.slice(0, 3);
    d.workspace.example = ['Far too short.'];
    d.workspace.followUps = ['One?'];
    const out = check(d);
    expect(out).toContain('workspace: 3 rubric points, needs 5 to 8');
    expect(out).toContain('workspace: example has 3 words, needs 120 to 350');
    expect(out).toContain('workspace: 1 follow-ups, needs 3 to 5');
  });
  it('design counts and word limits', () => {
    const d = clone(kanban);
    if (d.workspace.kind !== 'design') throw new Error('sample changed');
    d.workspace.sections = d.workspace.sections.slice(0, 2);
    d.workspace.rubric = [{ title: 'Only', points: ['one'] }];
    d.workspace.timeBox = 2;
    const out = check(d);
    expect(out).toContain('workspace: 2 sections, needs 4 to 7');
    expect(out).toContain('workspace: rubric has 1 points, needs 8 to 20');
    expect(out).toContain('workspace: timeBox 2 must be whole minutes, 10 to 90');
  });
  it('code workspace parts and hints', () => {
    const d: InterviewDrill = {
      ...clone(kanban),
      slug: 'promise-race',
      title: 'Promise.race',
      module: 'async-javascript',
      workspace: { kind: 'code', exports: ['race'], starter: 'x', solution: 'y', hints: ['one'], parts: [{ title: 'Part', brief: ['short'], tests: [{ name: 'a', code: 'x' }] }] },
    };
    const out = check(d);
    expect(out).toContain('workspace: 1 hints, needs 2 to 3');
    expect(out).toContain('workspace: part 1 brief has 1 words, needs 15 to 90');
    expect(out).toContain('workspace: part 1 has 1 tests, needs 2 to 8');
  });
});

describe('lessons', () => {
  it('story lessons may leave out recap complexity, code lessons may not', () => {
    const recap = star.steps[star.steps.length - 1] as RecapStep;
    const out: string[] = [];
    checkStep(recap, 7, out, { requireComplexity: false });
    expect(out).toEqual([]);
    checkStep(recap, 7, out, { requireComplexity: true });
    expect(out).toContain('step 8: recap needs complexity { time, space }');
  });
  it('a lesson needs exactly one challenge and the recap last', () => {
    const l = clone(star);
    l.steps = l.steps.filter((s) => s.kind !== 'challenge');
    expect(check(l)).toContain('0 challenge steps, needs exactly 1');
  });
});

describe('quiz', () => {
  const good: Quiz = { question: 'What prints?', options: ['1', '2'], answer: 0, explain: 'Because.' };
  const run = (q: Quiz) => {
    const out: string[] = [];
    checkQuiz(q, 'step 2', out);
    return out;
  };
  it('accepts a valid quiz', () => expect(run(good)).toEqual([]));
  it('needs 2 to 4 options and a valid answer', () => {
    expect(run({ ...good, options: ['only'] })).toContain('step 2 quiz: 1 options, needs 2 to 4');
    expect(run({ ...good, answer: 2 })).toContain('step 2 quiz: answer 2 is not an option index');
    expect(run({ ...good, options: ['a', 'a'] })).toContain('step 2 quiz: options repeat');
  });
  it('keeps the explanation to 40 words', () => {
    expect(run({ ...good, explain: 'word '.repeat(41) })).toContain('step 2 quiz: explain has 41 words, max 40');
  });
});

describe('copy rules on the raw file', () => {
  const run = (src: string, companies = true) => {
    const out: string[] = [];
    checkSourceCopy(src, out, { companies });
    return out;
  };
  it('rejects em and en dashes, comments included', () => {
    expect(run('// a \u2014 b')).toEqual(['line 1: contains an em dash']);
    expect(run('ok\nx \u2013 y')).toEqual(['line 2: contains an en dash']);
  });
  it('rejects Leetify in any case', () => expect(run('leetify')).toEqual(['line 1: contains "Leetify"']));
  it('rejects real company names in interview files, whole words only', () => {
    expect(run('As asked at Google last year')[0]).toMatch(/names "Google"/);
    expect(run('const meta = {}; googleish')).toEqual([]);
    expect(run('Google', false)).toEqual([]);
  });
});

describe('hash map text', () => {
  const map = (entries: { key: string | number; value?: string | number }[]) => ({ kind: 'hashmap' as const, id: 'm', entries });
  const run = (entries: { key: string | number; value?: string | number }[]) => {
    const out: string[] = [];
    checkStructure(map(entries), 'step 1', out);
    return out;
  };
  it(`allows keys up to ${HASHMAP_KEY_MAX} and values up to ${HASHMAP_VALUE_MAX} characters`, () => {
    expect(run([{ key: 'result', value: 'function' }, { key: 12, value: 3 }, { key: 'set' }])).toEqual([]);
  });
  it('rejects a long key or value, which would spill onto the next entry', () => {
    const out = run([{ key: 'results', value: 'ok' }, { key: 'var', value: 'undefined' }]);
    expect(out).toContain('step 1 hashmap "m": key "results" is longer than 6 characters');
    expect(out).toContain('step 1 hashmap "m": value "undefined" of key "var" is longer than 8 characters');
    expect(out).toHaveLength(2);
  });
});
