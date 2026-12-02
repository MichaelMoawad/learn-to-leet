// Course-order helpers shared by Home, the lesson header, the drawer and the recap.
import { allLessonSlugs, getLesson, hasLesson, moduleForLesson, modules } from '../content';
import type { Lesson, Module } from '../content/schema';
import type { CourseNav } from '../lesson/courseNav';

/** "longest-substring-without-repeating-characters" -> "Longest Substring Without Repeating Characters". */
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);

export function titleFromSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .join(' ');
}

export function lessonTitle(slug: string): string {
  return getLesson(slug)?.title ?? titleFromSlug(slug);
}

/** The next authored lesson after `slug` in course order, if any. */
export function nextAvailableLesson(slug: string): Lesson | undefined {
  const i = allLessonSlugs.indexOf(slug);
  for (let j = i + 1; j < allLessonSlugs.length; j++) {
    if (hasLesson(allLessonSlugs[j])) return getLesson(allLessonSlugs[j]);
  }
  return undefined;
}

/** "Arrays and Hashing", 1, 2 for "lesson 1 of 2" in the header. */
export function lessonPosition(slug: string): { module?: Module; n: number; of: number } {
  const module = moduleForLesson(slug);
  if (!module) return { n: 0, of: 0 };
  return { module, n: module.lessons.indexOf(slug) + 1, of: module.lessons.length };
}

export const lessonPath = (slug: string, step?: number) => (step && step > 1 ? `/learn/${slug}?step=${step}` : `/learn/${slug}`);

/** Course context for a LeetCode lesson page: header position, next lesson and the drawer outline. */
export function leetcodeNav(lesson: Pick<Lesson, 'slug' | 'title'>): CourseNav {
  const { module, n, of } = lessonPosition(lesson.slug);
  const next = nextAvailableLesson(lesson.slug);
  return {
    section: 'lessons',
    storageKey: lesson.slug,
    docTitle: `${lesson.title} | Learn to Leet`,
    moduleTitle: module?.title,
    n,
    of,
    next: next && { title: next.title, path: lessonPath(next.slug) },
    home: { label: 'All lessons', path: '/' },
    outline: (progress) =>
      modules.map((m) => ({
        slug: m.slug,
        title: m.title,
        items: m.lessons.map((slug) => {
          const p = progress[slug];
          const solved = !!(p?.solved.python || p?.solved.typescript);
          return {
            slug,
            title: lessonTitle(slug),
            path: hasLesson(slug) ? lessonPath(slug) : undefined,
            status: solved
              ? { text: 'Solved', tone: 'green' as const }
              : p?.completed
                ? { text: 'Done', tone: 'cyan' as const }
                : p && p.step > 1
                  ? { text: `Step ${p.step}`, tone: 'amber' as const }
                  : undefined,
          };
        }),
      })),
  };
}
