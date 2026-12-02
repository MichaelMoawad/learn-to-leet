import { describe, expect, it } from 'vitest';
import {
  INTERVIEW_TOTAL,
  getInterviewItem,
  interviewDoneCount,
  interviewItems,
  interviewKey,
  interviewModules,
  interviewPath,
  kindGroup,
  loadInterviewItem,
  neighbourDrill,
  nextInterviewLesson,
} from '../../src/content/interview';
import { interviewNav, interviewStatus } from '../../src/interview/course';
import { lengthVerdict, speakingSeconds } from '../../src/interview/story/speaking';
import { leetcodeNav } from '../../src/app/course';
import { getLesson } from '../../src/content';

describe('interview index', () => {
  it('lists every manifest item once, in curriculum order', () => {
    const slugs = interviewModules.flatMap((m) => m.items.map((i) => i.slug));
    expect(interviewItems.map((i) => i.slug)).toEqual(slugs);
    expect(INTERVIEW_TOTAL).toBe(slugs.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('marks items with a file as ready', () => {
    expect(getInterviewItem('star-stories')?.ready).toBe(true);
    expect(getInterviewItem('kanban-board-design')?.ready).toBe(true);
    expect(getInterviewItem('shipped-a-bug')?.ready).toBe(true);
    expect(getInterviewItem('why-here')?.ready).toBe(true);
    expect(getInterviewItem('nope')).toBeUndefined();
  });

  it('numbers lessons and drills separately within a module', () => {
    const star = getInterviewItem('star-stories')!;
    expect([star.n, star.of, star.moduleTitle]).toEqual([1, 2, 'Values and behavioural']);
    const bug = getInterviewItem('shipped-a-bug')!;
    expect([bug.n, bug.of]).toEqual([1, 8]);
  });

  it('builds paths and store keys', () => {
    expect(interviewKey('star-stories')).toBe('interview:star-stories');
    expect(interviewPath({ slug: 'star-stories', kind: 'lesson' })).toBe('/interview/learn/star-stories');
    expect(interviewPath({ slug: 'star-stories', kind: 'lesson' }, 3)).toBe('/interview/learn/star-stories?step=3');
    expect(interviewPath({ slug: 'shipped-a-bug', kind: 'drill' })).toBe('/interview/drill/shipped-a-bug');
  });

  it('groups workspace kinds for the hub filter', () => {
    expect(kindGroup.testing).toBe('code');
    expect(kindGroup.ui).toBe('browser');
    expect(kindGroup.story).toBe('story');
  });

  it('loads a file only for its own kind', async () => {
    expect((await loadInterviewItem('star-stories', 'lesson'))?.title).toBe('Stories with STAR');
    expect(await loadInterviewItem('star-stories', 'drill')).toBeUndefined();
    expect(await loadInterviewItem('not-a-question')).toBeUndefined();
    expect((await loadInterviewItem('kanban-board-design'))?.workspace.kind).toBe('design');
  });

  it('finds neighbouring ready drills inside the module only', () => {
    // shipped-a-bug is the first behavioural drill, so nothing comes before it.
    expect(neighbourDrill('shipped-a-bug', -1)).toBeUndefined();
    const next = neighbourDrill('shipped-a-bug', 1);
    if (next) expect([next.module, next.kind, next.ready]).toEqual(['behavioural', 'drill', true]);
    expect(neighbourDrill('nope', 1)).toBeUndefined();
  });

  it('finds the next ready lesson after this one, across modules', () => {
    const lessons = interviewItems.filter((i) => i.kind === 'lesson');
    const next = nextInterviewLesson('star-stories');
    if (next) {
      expect(next.kind).toBe('lesson');
      expect(next.ready).toBe(true);
      expect(lessons.indexOf(next)).toBeGreaterThan(lessons.findIndex((l) => l.slug === 'star-stories'));
    }
  });

  it('counts done from solved.done under the interview key', () => {
    const progress = {
      'interview:star-stories': { step: 8, completed: true, solved: { done: true } },
      'interview:shipped-a-bug': { step: 1, completed: false, solved: {} },
      'star-stories': { step: 1, completed: false, solved: { done: true } }, // wrong key, ignored
    };
    expect(interviewDoneCount(progress)).toBe(1);
  });
});

describe('course context', () => {
  it('interview lessons use the interview key, section and hub', () => {
    const nav = interviewNav({ slug: 'star-stories', title: 'Stories with STAR' });
    expect(nav.storageKey).toBe('interview:star-stories');
    expect(nav.section).toBe('interview');
    expect(nav.home.path).toBe('/interview');
    expect(nav.moduleTitle).toBe('Values and behavioural');
    const outline = nav.outline({ 'interview:shipped-a-bug': { step: 1, completed: false, solved: { done: true } } });
    expect(outline).toHaveLength(interviewModules.length);
    const bug = outline.flatMap((m) => m.items).find((i) => i.slug === 'shipped-a-bug')!;
    expect(bug).toMatchObject({ tag: 'Drill', path: '/interview/drill/shipped-a-bug', status: { text: 'Done' } });
    expect(outline.flatMap((m) => m.items).find((i) => i.slug === 'why-here')?.path).toBe('/interview/drill/why-here');
  });

  it('interview status: done, read, step', () => {
    expect(interviewStatus({ step: 3, completed: true, solved: { done: true } })?.text).toBe('Done');
    expect(interviewStatus({ step: 3, completed: true, solved: {} })?.text).toBe('Read');
    expect(interviewStatus({ step: 3, completed: false, solved: {} })?.text).toBe('Step 3');
    expect(interviewStatus(undefined)).toBeUndefined();
  });

  it('LeetCode lessons keep the bare slug and the LeetCode course', () => {
    const nav = leetcodeNav(getLesson('two-sum')!);
    expect(nav.storageKey).toBe('two-sum');
    expect(nav.section).toBe('lessons');
    expect(nav.next?.path).toMatch(/^\/learn\//);
    const item = nav.outline({ 'two-sum': { step: 2, completed: true, solved: { python: true } } })[0].items[0];
    expect(item).toMatchObject({ slug: 'two-sum', path: '/learn/two-sum', status: { text: 'Solved', tone: 'green' } });
  });
});

describe('speaking time', () => {
  it('estimates at 150 words a minute', () => {
    expect(speakingSeconds(0)).toBe(0);
    expect(speakingSeconds(150)).toBe(60);
    expect(speakingSeconds(300)).toBe(120);
  });
  it('calls under 90s short, 90 to 150 right, over 150 long', () => {
    expect(lengthVerdict(60).tone).toBe('dim');
    expect(lengthVerdict(120).tone).toBe('good');
    expect(lengthVerdict(200).tone).toBe('long');
  });
});
