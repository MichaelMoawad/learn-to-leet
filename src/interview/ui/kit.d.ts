// Types for kit.js, which stays plain JS so the browser runner can inline its source.

export interface KitHelpers {
  expect: (actual: unknown) => unknown;
  clock: FakeClock | null;
  flush(): Promise<void>;
  spy: (impl?: (...args: unknown[]) => unknown) => ((...args: unknown[]) => unknown) & { calls: unknown[][]; callCount: number };
  deferred: () => { promise: Promise<unknown>; resolve(v?: unknown): void; reject(e?: unknown): void };
  $(sel: string): Element | null;
  $$(sel: string): Element[];
  getByRole(role: string, opts?: RoleOptions): Element;
  queryByRole(role: string, opts?: RoleOptions): Element | null;
  getAllByRole(role: string, opts?: RoleOptions): Element[];
  getByText(text: TextMatcher): Element;
  getByLabelText(label: TextMatcher): Element;
  click(el: Element): Promise<void>;
  type(el: Element, text: string): Promise<void>;
  clear(el: Element): Promise<void>;
  press(key: string, el?: Element): Promise<void>;
  focus(el: Element): Promise<void>;
  hover(el: Element): Promise<void>;
  unhover(el: Element): Promise<void>;
}

export type TextMatcher = string | RegExp | ((text: string, el: Element) => boolean);

export interface RoleOptions {
  name?: TextMatcher;
  hidden?: boolean;
  checked?: boolean | 'mixed';
  selected?: boolean;
  pressed?: boolean;
  expanded?: boolean;
  level?: number;
}

export interface FakeClock {
  now(): number;
  pending(): number;
  tick(ms?: number): Promise<void>;
  runAll(): Promise<void>;
}

export interface PageOptions {
  clock?: 'fake' | 'real';
  macrotask(fn: () => void): void;
  evaluate(code: string, filename: string): void;
  nativeFormSubmit?: boolean;
  loopBudgetMs?: number;
  onConsole?(level: string, text: string): void;
}

export interface Page {
  helpers: KitHelpers;
  logs: string[];
  errors: unknown[];
  realNow(): number;
  load(setup: string | undefined, js: string): string | null;
  test(code: string, timeoutMs?: number): Promise<{ ok: boolean; message?: string; ms: number }>;
}

// Windows from the browser and from happy-dom both pass; the kit only uses standard DOM members.
export function preparePage(win: unknown, options: PageOptions): Page;
export function guardLoops(src: string): string;
export function fmt(v: unknown): string;
export function createDom(win: unknown): {
  roleOf(el: Element): string | null;
  accessibleName(el: Element): string;
  isHidden(el: Element): boolean;
} & Pick<KitHelpers, '$' | '$$' | 'getByRole' | 'queryByRole' | 'getAllByRole' | 'getByText' | 'getByLabelText'>;
export function bootFrame(win: unknown, config: unknown): () => void;
export const KIT_NAMES: string[];
export const LOOP_GUARD: string;
export const NEVER_FINISHED: string;
