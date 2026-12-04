// The interview section (SPEC 10). Lesson and drill files load lazily, one chunk each, so Home and
// the hub only carry the manifest until a page asks for a file.
import type { InterviewDrill, InterviewItem, InterviewLesson, InterviewModuleSlug, WorkspaceKind } from '../interview-schema';
import { interviewModules, type InterviewManifestItem, type InterviewModule } from './modules';

export { interviewModules, type InterviewManifestItem, type InterviewModule } from './modules';

const lessonLoaders = import.meta.glob<{ default: InterviewLesson }>('./lessons/*.ts');
const drillLoaders = import.meta.glob<{ default: InterviewDrill }>('./drills/*.ts');

const loaderFor = (kind: 'lesson' | 'drill', slug: string) =>
  kind === 'lesson' ? lessonLoaders[`./lessons/${slug}.ts`] : drillLoaders[`./drills/${slug}.ts`];

export interface InterviewEntry extends InterviewManifestItem {
  module: InterviewModuleSlug;
  moduleTitle: string;
  /** A file exists for it. False renders as "Coming soon". */
  ready: boolean;
  /** 1-based position among the module's items of the same kind ("lesson 2 of 4", "drill 3 of 8"). */
  n: number;
  of: number;
}

export const interviewItems: InterviewEntry[] = interviewModules.flatMap((m) =>
  m.items.map((item) => {
    const same = m.items.filter((i) => i.kind === item.kind);
    return {
      ...item,
      module: m.slug,
      moduleTitle: m.title,
      ready: !!loaderFor(item.kind, item.slug),
      n: same.indexOf(item) + 1,
      of: same.length,
    };
  }),
);

export const INTERVIEW_TOTAL = interviewItems.length;

/** Progress and draft key in the shared store. */
export const interviewKey = (slug: string) => `interview:${slug}`;

export const interviewPath = (item: Pick<InterviewManifestItem, 'slug' | 'kind'>, step?: number) =>
  item.kind === 'lesson' ? `/interview/learn/${item.slug}${step && step > 1 ? `?step=${step}` : ''}` : `/interview/drill/${item.slug}`;

/** Hub filter groups: Code covers code and testing workspaces, Browser is the UI workspace. */
export type KindFilter = 'all' | 'code' | 'browser' | 'quiz' | 'design' | 'story';
export const kindGroup: Record<WorkspaceKind, Exclude<KindFilter, 'all'>> = {
  code: 'code',
  testing: 'code',
  ui: 'browser',
  design: 'design',
  story: 'story',
  quiz: 'quiz',
};
export const kindLabel: Record<WorkspaceKind, string> = { code: 'Code', testing: 'Testing', ui: 'Browser', design: 'Design', story: 'Story', quiz: 'Quiz' };

export function getInterviewItem(slug: string): InterviewEntry | undefined {
  return interviewItems.find((i) => i.slug === slug);
}

export function getInterviewModule(slug: InterviewModuleSlug): InterviewModule | undefined {
  return interviewModules.find((m) => m.slug === slug);
}

/** Loads a lesson or drill. Undefined when the slug is unknown, not written yet, or not of `kind`. */
export async function loadInterviewItem(slug: string, kind: 'lesson'): Promise<InterviewLesson | undefined>;
export async function loadInterviewItem(slug: string, kind: 'drill'): Promise<InterviewDrill | undefined>;
export async function loadInterviewItem(slug: string, kind?: 'lesson' | 'drill'): Promise<InterviewItem | undefined>;
export async function loadInterviewItem(slug: string, kind?: 'lesson' | 'drill'): Promise<InterviewItem | undefined> {
  const entry = getInterviewItem(slug);
  if (!entry?.ready || (kind && entry.kind !== kind)) return undefined;
  const load = loaderFor(entry.kind, entry.slug);
  return load ? (await load()).default : undefined;
}

/** The nearest ready drill before or after `slug` within its module. */
export function neighbourDrill(slug: string, dir: 1 | -1): InterviewEntry | undefined {
  const entry = getInterviewItem(slug);
  if (!entry) return undefined;
  const drills = interviewItems.filter((i) => i.module === entry.module && i.kind === 'drill');
  const i = drills.findIndex((d) => d.slug === slug);
  for (let j = i + dir; j >= 0 && j < drills.length; j += dir) if (drills[j].ready) return drills[j];
  return undefined;
}

/** The next ready interview lesson after `slug`, across modules in curriculum order. */
export function nextInterviewLesson(slug: string): InterviewEntry | undefined {
  const lessons = interviewItems.filter((i) => i.kind === 'lesson');
  const i = lessons.findIndex((l) => l.slug === slug);
  return lessons.slice(i + 1).find((l) => l.ready);
}

/** Done means the workspace was solved or marked done (`solved.done`). */
export function isInterviewDone(progress: Record<string, { solved: Partial<Record<string, boolean>> } | undefined>, slug: string): boolean {
  return !!progress[interviewKey(slug)]?.solved.done;
}

export function interviewDoneCount(progress: Record<string, { solved: Partial<Record<string, boolean>> } | undefined>, items: InterviewEntry[] = interviewItems): number {
  return items.filter((i) => isInterviewDone(progress, i.slug)).length;
}
