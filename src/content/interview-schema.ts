// Beyond LeetCode, the interview section (SPEC section 10). This file is the contract shared by the
// platform (pages, store, check-content), the code workspace (src/interview/code) and the UI
// workspace (src/interview/ui). Change it only by agreement: every content file depends on it.
import type { Difficulty, Markdown, Problem, Step } from './schema';

export type InterviewModuleSlug =
  | 'async-javascript'
  | 'react-js-fundamentals'
  | 'practical-coding'
  | 'browser-coding'
  | 'design'
  | 'behavioural'
  | 'ai-engineering';

export type WorkspaceKind = 'code' | 'testing' | 'ui' | 'design' | 'story' | 'quiz';

interface InterviewItemBase {
  slug: string;          // unique across lessons and drills, equal to the file name
  title: string;         // as in the manifest (src/content/interview/modules.ts)
  module: InterviewModuleSlug;
  topic: string;         // short tag, 4 words or fewer, e.g. "Promise combinators"
  difficulty: Difficulty;
  minutes: number;
  problem: Problem;      // the prompt as an interviewer would give it. `examples` may be [] for design and story.
  workspace: Workspace;
  /**
   * "Check yourself" and "They might push on" under a workspace that has none of its own (code,
   * testing, ui, quiz). Design and story workspaces carry their own rubric and follow-ups instead.
   */
  selfCheck?: SelfCheck;
}

export interface SelfCheck {
  points: string[];      // 4 to 8 "I can..." statements, ticked by the user, never gating done
  followUps: string[];   // 3 to 5 questions an interviewer would push on
}

/** A stepped lesson: the same steps, scenes and rules as a LeetCode lesson, with a workspace instead of a sandbox challenge. */
export interface InterviewLesson extends InterviewItemBase {
  kind: 'lesson';
  youllLearn: string[];  // 3 or 4
  steps: Step[];         // 5 to 10, exactly one challenge step, recap last. Recap complexity is optional here.
}

/** A practice question: prompt and workspace, no walkthrough. */
export interface InterviewDrill extends InterviewItemBase {
  kind: 'drill';
  lesson?: string;       // slug of the interview lesson that teaches the idea
}

export type InterviewItem = InterviewLesson | InterviewDrill;

export type Workspace = CodeWorkspace | TestingWorkspace | UiWorkspace | DesignWorkspace | StoryWorkspace | QuizWorkspace;

/**
 * Interviews add requirements mid-question. A workspace has 1 to 4 parts; part k + 1 unlocks once
 * part k passes (the user may also open it early). The brief says what the new requirement is.
 */
export interface Part<T> {
  title: string;         // 6 words or fewer
  brief: Markdown[];     // the follow-up requirement, 15 to 90 words
  tests: T[];            // 2 to 8
}

/**
 * A test is the body of an async function, written in plain JS. It passes when it finishes without
 * throwing. Variables in scope:
 * - every name in `exports` (code workspace) or `document` / `window` and the DOM helpers (UI workspace)
 * - `expect(actual)`: toBe, toEqual, toBeTruthy, toBeFalsy, toBeNull, toBeUndefined, toBeDefined,
 *   toBeCloseTo, toBeGreaterThan, toBeGreaterThanOrEqual, toBeLessThan, toBeLessThanOrEqual,
 *   toThrow(msg?), toBeInstanceOf, toHaveLength, toContain, toHaveBeenCalled, toHaveBeenCalledTimes,
 *   toHaveBeenCalledWith (spies), `.not`, and `await expect(p).resolves.X(...)` / `await expect(p).rejects.toThrow(msg?)`
 * - `clock`: the fake clock (unless `clock: 'real'`): `now()` (ms since the test started),
 *   `await tick(ms)` runs due timers in order with microtasks flushed between them, `await runAll()`,
 *   `pending()` (timers waiting). Fake `Date.now()` starts at a fixed date, not 0.
 * - `flush()`: await every queued microtask
 * - `spy(impl?)`: a function that records `.calls` (argument arrays) and `.callCount`
 * - `deferred()`: `{ promise, resolve, reject }`
 * The test code is shown to the user when they open a failing row, so write it to be read.
 */
export interface ScriptTest {
  name: string;          // short lowercase phrase, unique in the workspace
  code: string;
}

/** Write an implementation in JS / TS, judged by script tests. */
export interface CodeWorkspace {
  kind: 'code';
  exports: string[];     // functions or classes the user's code must define, e.g. ['debounce']
  starter: string;       // TypeScript (plain JS is valid). Signatures and a one-line comment each.
  solution: string;      // one reference that passes every part
  parts: Part<ScriptTest>[];
  hints: string[];       // 2 or 3
  clock?: 'fake' | 'real'; // default 'fake': setTimeout, setInterval, their clears, Date.now and performance.now are faked in user code
  timeoutMs?: number;    // per test, default 2000
}

/**
 * The user writes tests instead of code. Their file calls `test(name, async () => { ... })` with the
 * same `expect`, `clock`, `flush`, `spy`, `deferred`, and the code under test in scope under its
 * own name (the value of `subject`, e.g. `LRUCache`), taken from `correct` or a mutant.
 * Rows: "passes on the correct version" plus one "catches: <mutant name>" per mutant. Solved when
 * every test passes on `correct` and each mutant fails at least one test.
 */
export interface TestingWorkspace {
  kind: 'testing';
  subject: string;       // the name the tests call, e.g. 'LRUCache'
  correct: string;       // a correct implementation, shown read-only next to the editor
  mutants: { name: string; code: string }[]; // 3 to 6 buggy versions; name says the bug class, e.g. "forgets to refresh on get"
  starter: string;       // one example test that passes on correct and catches no mutant
  solution: string;      // a test file that catches every mutant
  hints: string[];
  clock?: 'fake' | 'real';
  timeoutMs?: number;
}

export interface UiFiles { html: string; css: string; js: string }

/**
 * Build a small interface in plain HTML, CSS and JS (no framework). Tests run inside a fresh copy of
 * the page for every test, after `setup` and the user's JS. DOM helpers in test scope: `$(sel)`,
 * `$$(sel)`, `getByRole(role, { name? })`, `queryByRole`, `getAllByRole`, `getByText(text)`,
 * `getByLabelText(label)`, `click(el)`, `type(el, text)`, `clear(el)`, `press(key, el?)`, `focus(el)`,
 * `hover(el)`, `unhover(el)`. Role queries also take `checked`, `selected`, `pressed`, `expanded`, `level`.
 * `html` is the page body only (no doctype, head or body tags).
 */
export interface UiWorkspace {
  kind: 'ui';
  starter: UiFiles;
  solution: UiFiles;
  setup?: string;        // runs before the user's JS in preview and tests: fake APIs and data (window.api, ...)
  parts: Part<ScriptTest>[];
  hints: string[];
  clock?: 'fake' | 'real'; // default 'fake' in tests; the live preview always uses real time
  timeoutMs?: number;
}

/** A design round: timed notes, then a self-check against what strong answers cover. */
export interface DesignWorkspace {
  kind: 'design';
  timeBox: number;       // minutes on the timer, usually 35 to 45
  sections: { title: string; prompt: string }[];   // the notes the user fills, in interview order, 4 to 7
  rubric: { title: string; points: string[] }[];   // grouped, 8 to 20 points in total
  modelAnswer: Markdown[]; // 150 to 600 words, revealed on request
  followUps: string[];   // 3 to 6 questions an interviewer would push on
}

/** A behavioural question: a structured story, then a self-check. */
export interface StoryWorkspace {
  kind: 'story';
  question: string;      // the question as asked
  listensFor: string[];  // 3 to 5 things the interviewer listens for
  fields: { title: string; prompt: string }[];     // usually Situation, Task, Action, Result, Reflection
  rubric: string[];      // 5 to 8 self-check points
  example: Markdown[];   // 120 to 350 words, first person, a fictional engineer, never a real person or company
  followUps: string[];   // 3 to 5
}

/** A "what happens next" check inside a concept step (lessons only, both sections). */
export interface Quiz {
  question: Markdown;
  code?: string;         // a short snippet shown in a code block
  options: string[];     // 2 to 4
  answer: number;        // index into options
  explain: Markdown;     // shown after any answer, 40 words or fewer
  verify?: 'logs';       // see QuizQuestion.verify
}

/**
 * One multiple-choice question in a timed quiz set. With `verify: 'logs'`, check-content runs `code`
 * as a classic (sloppy mode) script in Node with console, timers, queueMicrotask and structuredClone,
 * waits for timers to settle, and requires the logged lines (each formatted like console.log, lines
 * joined by ", ") to equal `options[answer]` exactly. An uncaught error adds its name (e.g.
 * "TypeError") as a line. Use it on every "what does this log?" question written in plain JS.
 */
export interface QuizQuestion {
  question: Markdown;
  code?: string;         // shown in a code block; JS, TS or JSX
  options: string[];     // 2 to 5, plain text, no Markdown
  answer: number;        // index into options
  explain: Markdown;     // shown right after the answer, 15 to 60 words
  verify?: 'logs';
}

/**
 * A timed multiple-choice set, in the style of take-home theory quizzes. The user may turn on negative
 * marking before starting (correct +1, wrong -0.25, skipped 0) and the timer. Each answer shows the
 * explanation at once. Done when a run finishes with at least `passPercent` of questions correct.
 */
export interface QuizWorkspace {
  kind: 'quiz';
  minutes: number;       // the timer for the whole set, e.g. 12
  passPercent: number;   // usually 70
  questions: QuizQuestion[]; // exactly 10 for a drill
}
