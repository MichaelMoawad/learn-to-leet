// Solved state for practice problems. Practice progress lives in the shared store under
// `practice:<slug>`; a problem that comes from a lesson also counts as solved where the lesson was.
import type { Language } from '../content/schema';
import type { LessonProgress } from '../app/store';
import type { PracticeEntry } from '../content/practice/manifest';
import { storageKey } from '../sandbox/consoleLog';

export type Solved = Record<Language, boolean>;

export function practiceSolved(progress: Record<string, LessonProgress>, entry: PracticeEntry): Solved {
  const own = progress[storageKey(entry.slug, 'practice')]?.solved ?? {};
  const lesson = entry.lesson ? (progress[entry.lesson]?.solved ?? {}) : {};
  return { python: !!(own.python || lesson.python), typescript: !!(own.typescript || lesson.typescript) };
}

export const isSolved = (s: Solved) => s.python || s.typescript;

export function solvedCount(progress: Record<string, LessonProgress>, entries: PracticeEntry[]): number {
  return entries.filter((e) => isSolved(practiceSolved(progress, e))).length;
}
