// Course context for interview lesson pages: header position, next lesson and the drawer outline
// follow the interview curriculum (SPEC 10.1).
import type { InterviewLesson } from '../content/interview-schema';
import type { LessonProgress } from '../app/store';
import type { CourseNav, OutlineItem, OutlineModule } from '../lesson/courseNav';
import { getInterviewItem, interviewKey, interviewModules, interviewItems, interviewPath, nextInterviewLesson } from '../content/interview';

/** Done (the workspace was solved or marked done), Read (the recap was reached), or the step reached. */
export function interviewStatus(p: LessonProgress | undefined): OutlineItem['status'] {
  if (p?.solved.done) return { text: 'Done', tone: 'green' };
  if (p?.completed) return { text: 'Read', tone: 'cyan' };
  if (p && p.step > 1) return { text: `Step ${p.step}`, tone: 'amber' };
  return undefined;
}

export function interviewOutline(progress: Record<string, LessonProgress>): OutlineModule[] {
  return interviewModules.map((m) => ({
    slug: m.slug,
    title: m.title,
    items: interviewItems
      .filter((i) => i.module === m.slug)
      .map((i) => ({
        slug: i.slug,
        title: i.title,
        tag: i.kind === 'drill' ? 'Drill' : undefined,
        path: i.ready ? interviewPath(i) : undefined,
        status: interviewStatus(progress[interviewKey(i.slug)]),
      })),
  }));
}

export function interviewNav(lesson: Pick<InterviewLesson, 'slug' | 'title'>): CourseNav {
  const entry = getInterviewItem(lesson.slug);
  const next = nextInterviewLesson(lesson.slug);
  return {
    section: 'interview',
    storageKey: interviewKey(lesson.slug),
    docTitle: `${lesson.title} | Interview | Learn to Leet`,
    moduleTitle: entry?.moduleTitle,
    n: entry?.n ?? 0,
    of: entry?.of ?? 0,
    next: next && { title: next.title, path: interviewPath(next) },
    home: { label: 'Interview hub', path: '/interview' },
    outline: interviewOutline,
  };
}
