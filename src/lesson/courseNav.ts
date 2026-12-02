// What the lesson page needs to know about the course a lesson sits in. LeetCode lessons build
// theirs in app/course.ts, interview lessons in interview/course.ts, so one LessonView serves both.
import type { Difficulty, Problem, Step } from '../content/schema';
import type { LessonProgress } from '../app/store';
import type { Section } from '../ui/SectionSwitch';

/** The parts of a lesson the page renders. `Lesson` and `InterviewLesson` both fit. */
export interface LessonLike {
  slug: string;
  title: string;
  difficulty: Difficulty;
  minutes: number;
  youllLearn: string[];
  problem: Problem;
  steps: Step[];
}

export interface OutlineItem {
  slug: string;
  title: string;
  /** Undefined while the item has no file: shown as "Soon" and not a link. */
  path?: string;
  /** Small label before the status, e.g. "Drill". */
  tag?: string;
  status?: { text: string; tone: 'green' | 'cyan' | 'amber' };
}

export interface OutlineModule {
  slug: string;
  title: string;
  items: OutlineItem[];
}

export interface CourseNav {
  section: Section;
  /** Progress key in the store: the bare slug for LeetCode lessons, `interview:<slug>` for interview lessons. */
  storageKey: string;
  docTitle: string;
  moduleTitle?: string;
  n: number;
  of: number;
  next?: { title: string; path: string };
  /** Where the last step goes when there is no next lesson. */
  home: { label: string; path: string };
  outline(progress: Record<string, LessonProgress>): OutlineModule[];
}
