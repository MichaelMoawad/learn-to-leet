// The practice list. Problem files (`./<slug>.ts`, one per problem, default export) load lazily,
// so the home page and the list only carry the manifest. A problem with a lesson has no file: it
// is built from the lesson's problem and challenge.
import type { Lesson, PracticeProblem } from '../schema';
import { getLesson } from '../index';
import { manifest, type PracticeEntry } from './manifest';

export { manifest, type PracticeEntry } from './manifest';

const loaders = import.meta.glob<{ default: PracticeProblem }>(['./*.ts', '!./index.ts', '!./manifest.ts']);
const hasFile = (slug: string) => `./${slug}.ts` in loaders;

export interface PracticeItem extends PracticeEntry {
  /** A problem file exists, or the lesson it comes from does. False renders as "Coming soon". */
  ready: boolean;
  /** 1-based position in the manifest. */
  n: number;
}

export const practiceList: PracticeItem[] = manifest.map((e, i) => ({
  ...e,
  n: i + 1,
  ready: e.lesson ? !!getLesson(e.lesson) : hasFile(e.slug),
}));

export const PRACTICE_TOTAL = practiceList.length;

/** Categories in manifest order. */
export const practiceCategories: PracticeEntry['category'][] = [...new Set(manifest.map((e) => e.category))];

export function getPracticeItem(slug: string): PracticeItem | undefined {
  return practiceList.find((p) => p.slug === slug);
}

/** A practice problem made from the lesson that teaches it. */
export function practiceFromLesson(entry: PracticeEntry, lesson: Lesson): PracticeProblem {
  return {
    slug: entry.slug,
    source: { leetcode: entry.lc, title: entry.title },
    title: entry.title,
    difficulty: entry.difficulty,
    category: entry.category,
    pattern: lesson.pattern,
    problem: lesson.problem,
    challenge: lesson.challenge,
  };
}

/** Loads the problem for a slug. Undefined when the slug is unknown or not written yet. */
export async function loadPracticeProblem(slug: string): Promise<PracticeProblem | undefined> {
  const entry = getPracticeItem(slug);
  if (!entry?.ready) return undefined;
  if (entry.lesson) {
    const lesson = getLesson(entry.lesson);
    return lesson && practiceFromLesson(entry, lesson);
  }
  const load = loaders[`./${slug}.ts`];
  return load ? (await load()).default : undefined;
}

/** The nearest ready problem before or after `slug` in manifest order. */
export function neighbourProblem(slug: string, dir: 1 | -1): PracticeItem | undefined {
  const i = practiceList.findIndex((p) => p.slug === slug);
  if (i < 0) return undefined;
  for (let j = i + dir; j >= 0 && j < practiceList.length; j += dir) if (practiceList[j].ready) return practiceList[j];
  return undefined;
}
