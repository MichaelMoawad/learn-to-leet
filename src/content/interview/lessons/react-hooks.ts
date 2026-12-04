// Interview lesson, code workspace (SPEC 10). Teaches React hooks: render snapshots, batching, stale
// closures, effect timing and cleanup order, memo and refs, the rules of hooks. The workspace is a tiny
// hooks runtime the user builds in plain JS (no React in the worker).
// Scenes: a phase timeline (render, commit, cleanup, effect), arrays for dependency lists, snapshots and
// hook slots, a queue of pending updates, a hash map for the caching hooks.
// Copy rules: our own words, no company names, no em or en dashes anywhere in the file.
import type { ArrayStructure, HashMapStructure, QueueStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Phase = 'run' | 'dom' | 'undo' | 'fx';

const PHASES: { id: Phase; value: string; sub: string }[] = [
  { id: 'run', value: 'run', sub: 'render' },
  { id: 'dom', value: 'DOM', sub: 'commit' },
  { id: 'undo', value: 'undo', sub: 'cleanup' },
  { id: 'fx', value: 'fx', sub: 'effect' },
];

/** What happens after a state change, in order. Tones light the phase the step is about. */
const phases = (tones: Partial<Record<Phase, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'phases',
  label: 'one update',
  indices: false,
  cells: PHASES.map((p) => ({ id: p.id, value: p.value, sub: p.sub, tone: tones[p.id] })),
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'react-hooks',
  title: 'React hooks and stale closures',
  module: 'react-js-fundamentals',
  topic: 'Hooks and closures',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'Why every render is a snapshot, and how stale closures happen',
    'How batching and updater functions decide the next state',
    'When effects run, and the order of cleanups',
    'Which caching hook is worth it, and why hooks go by call order',
  ],

  problem: {
    statement: [
      'An interviewer asks you to explain hooks by building them. React is not available, so you write a tiny runtime in plain JavaScript: `mount(Component, props)` calls the component function and returns `{ rerender(props), unmount() }`.',
      'The hooks are module functions that find the component being rendered. Start with `useState`: it batches several updates into one re-render and accepts an updater function. Then add `useEffect` with dependencies and cleanup, then `useRef` and `useMemo`, and finally the rules that hooks must follow.',
    ],
    examples: [
      {
        input: 'A counter calls setCount(count + 1) twice in one tick',
        output: 'One re-render, and the count goes up by 1',
      },
      {
        input: 'useEffect(fn, []) and then rerender() twice',
        output: 'fn ran once',
      },
    ],
    constraints: [
      'Plain JavaScript only, no React',
      'Tests wait with flush() after mount, rerender and every state update',
      'A state update re-renders in a microtask, once per component per tick',
    ],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Every render is a snapshot',
      body: [
        'A component is a function, and React calls it again on every render. Inside one call, `count`, `props` and every handler are fixed values, like a photo of that moment.',
        'So `setCount(count + 1)` twice in one click reads the same old `count` both times. You asked for 1 and then 1 again, not 1 and 2.',
      ],
      scene: {
        structures: [phases({ run: 'active' })],
        vars: [
          { name: 'count', value: 0 },
          { name: 'asked', value: '1, 1', tone: 'bad' },
        ],
        caption: 'Both calls read the same count',
        leet: { at: 'phases/run' },
      },
    },
    {
      kind: 'concept',
      title: 'Batching and updater functions',
      body: [
        'React collects every set call from one event, then re-renders **once** with the final value. The new value never shows up inside the handler that set it.',
        'A plain value replaces whatever came before. A function, `setCount(c => c + 1)`, receives the latest queued value. Updates apply in the order you called them.',
      ],
      quiz: {
        question: 'After one click, what does the Counter show?',
        code: `function Counter() {
  const [count, setCount] = useState(0);
  const add = () => {
    setCount(count + 1);
    setCount(count + 1);
    setCount(c => c + 1);
  };
  return <button onClick={add}>{count}</button>;
}`,
        options: ['1', '2', '3', '0'],
        answer: 1,
        explain: 'The first two calls both queue the value 1. The updater then receives 1 and returns 2. React renders once, so the button shows 2.',
      },
      scene: {
        structures: [
          {
            kind: 'queue',
            id: 'updates',
            label: 'queued',
            items: [
              { id: 'u1', value: '=1', tone: 'compare' },
              { id: 'u2', value: '=1', tone: 'compare' },
              { id: 'u3', value: 'c+1', tone: 'active' },
            ],
          } satisfies QueueStructure,
          phases({ run: 'idle' }),
        ],
        vars: [
          { name: 'count', value: 0 },
          { name: 'next', value: 2, tone: 'active' },
        ],
        caption: 'Three updates, one render',
        leet: { at: 'updates/u3' },
      },
    },
    {
      kind: 'concept',
      title: 'Stale closures',
      body: [
        'A function remembers the render it was created in. A timer or effect set up in render 1 keeps seeing render 1 values, even after the screen shows 5.',
        'To fix it, avoid reading the old value: use an updater function, list the value in the dependency array, or read a ref that you keep current.',
      ],
      leet: { pose: 'hint', says: 'A closure remembers the render it was born in. Keep that sentence handy.' },
      quiz: {
        question: 'Each call to `render` stands for one React render. What is logged?',
        code: `function render(count) {
  setTimeout(() => console.log('count is', count), 100);
}
render(0);
render(1);
render(2);`,
        options: [
          'count is 2, count is 2, count is 2',
          'count is 0, count is 1, count is 2',
          'count is 2',
          'count is 0',
        ],
        answer: 1,
        explain: 'Each timer callback closed over its own render count. None of them sees a later value, which is exactly why an old effect shows old data.',
        verify: 'logs',
      },
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'renders',
            label: 'count per render',
            indices: false,
            cells: [
              { id: 'r1', value: 0, sub: 'render 1', tone: 'bad' },
              { id: 'r2', value: 1, sub: 'render 2', tone: 'visited' },
              { id: 'r3', value: 2, sub: 'render 3', tone: 'active' },
            ],
            pointers: [{ id: 'timer', at: 0, tone: 'bad' }],
          } satisfies ArrayStructure,
        ],
        vars: [
          { name: 'screen', value: 2 },
          { name: 'timer', value: 0, tone: 'bad' },
        ],
        caption: 'The timer is stuck on render 1',
        leet: { at: 'renders/r3' },
      },
    },
    {
      kind: 'concept',
      title: 'Dependency arrays',
      body: [
        'An effect runs after the render is on screen, never during it. Its second argument decides when it runs again.',
        'No array: after every render. Empty array: once, after the first render. `[a, b]`: once, then whenever an item changes, compared with `Object.is`. A value you leave out of the array stays frozen in the effect.',
      ],
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'deps',
            label: 'second argument',
            indices: false,
            cells: [
              { id: 'none', value: 'none', sub: 'always', tone: 'compare' },
              { id: 'empty', value: '[]', sub: 'once', tone: 'compare' },
              { id: 'list', value: '[a]', sub: 'a changed', tone: 'active' },
            ],
          } satisfies ArrayStructure,
          phases({ fx: 'active' }),
        ],
        vars: [{ name: 'a', value: 2, tone: 'active' }],
        caption: 'a changed, so the effect runs',
        leet: { at: 'deps/list' },
      },
    },
    {
      kind: 'concept',
      title: 'Cleanup runs first',
      body: [
        'An effect may return a cleanup function. When the effect must run again, React first runs the **previous** cleanup with the old values. All pending cleanups run before any new effect.',
        'Cleanup also runs on unmount. In development, StrictMode runs effect, cleanup, effect on mount to expose a missing cleanup.',
      ],
      leet: { pose: 'hint', says: 'Cleanup always belongs to the previous effect, never the new one.' },
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'order',
            label: 'order of events',
            indices: false,
            cells: [
              { id: 'r1', value: 'run', sub: 'render 1', tone: 'visited' },
              { id: 'e1', value: 'fx', sub: 'effect 1', tone: 'visited' },
              { id: 'r2', value: 'run', sub: 'render 2', tone: 'visited' },
              { id: 'c1', value: 'undo', sub: 'cleanup 1', tone: 'active' },
              { id: 'e2', value: 'fx', sub: 'effect 2', tone: 'idle' },
            ],
          } satisfies ArrayStructure,
        ],
        vars: [{ name: 'id', value: 2 }],
        caption: 'Old cleanup, then new effect',
        leet: { at: 'order/c1' },
      },
    },
    {
      kind: 'concept',
      title: 'memo, callback and ref',
      body: [
        '`useMemo` caches a value and `useCallback` caches a function, so a child wrapped in `React.memo` gets the same prop. They only pay off when something compares the result, or when the work is truly expensive.',
        '`useRef` is a mutable box that survives renders. Changing `.current` never re-renders, so keep timers and the latest value there, not what the screen shows.',
      ],
      scene: {
        structures: [
          {
            kind: 'hashmap',
            id: 'tools',
            label: 'what each keeps',
            entries: [
              { key: 'memo', value: 'value', tone: 'compare' },
              { key: 'cb', value: 'fn', tone: 'compare' },
              { key: 'ref', value: 'box', tone: 'active' },
            ],
          } satisfies HashMapStructure,
        ],
        caption: 'Changing a ref never re-renders',
        leet: { at: 'tools/ref' },
      },
    },
    {
      kind: 'concept',
      title: 'Rules of hooks',
      body: [
        'React has no names for your hooks. It keeps them in a list and matches each call to a slot by **position**. So hooks run at the top level, never inside an `if`, loop or early return.',
        'Skip one call on a later render and every hook after it reads the wrong slot, so state ends up in the wrong place.',
      ],
      leet: { pose: 'hint', says: 'Hooks have no names. Only their position in the call order.' },
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'first',
            label: 'render 1',
            cells: [
              { id: 'a0', value: 'st', tone: 'visited' },
              { id: 'a1', value: 'fx', tone: 'visited' },
              { id: 'a2', value: 'ref', tone: 'visited' },
            ],
          } satisfies ArrayStructure,
          {
            kind: 'array',
            id: 'second',
            label: 'render 2',
            cells: [
              { id: 'b0', value: 'fx', tone: 'bad' },
              { id: 'b1', value: 'ref', tone: 'bad' },
            ],
          } satisfies ArrayStructure,
        ],
        vars: [
          { name: 'slot 0 holds', value: 'state', tone: 'compare' },
          { name: 'call 0 is', value: 'effect', tone: 'bad' },
        ],
        caption: 'A skipped hook shifts every slot',
        leet: { at: 'second/b0' },
      },
    },
    {
      kind: 'challenge',
      title: 'Build a tiny hooks runtime',
      body: [
        'Write `mount`, `useState`, `useEffect`, `useRef` and `useMemo`. Hooks read the component that is rendering and match by call order. Batch updates into one microtask render, and get cleanup order right.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Hooks are a list of slots on a component, read in call order, and every render is a snapshot of that list.'],
      takeaways: [
        'A render is a snapshot: handlers and effects see the values of their own render.',
        'Updates batch into **one** render, and `c => c + 1` reads the latest queued value.',
        'Effects run after the render. The previous cleanup runs before the next effect, and on unmount.',
        'A ref persists without re-rendering. Memoising is wasted unless something compares the result.',
        'Hooks match by call order, so call them unconditionally at the top level.',
      ],
      complexity: { time: 'O(1) per hook call', space: 'O(hooks) per component' },
      scene: {
        structures: [phases({ run: 'good', dom: 'good', undo: 'good', fx: 'good' })],
        caption: 'Render, commit, cleanup, effect',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['mount', 'useState', 'useEffect', 'useRef', 'useMemo'],
    starter: `// Call Component(props) now, and return a handle for later renders.
function mount(Component: (props?: any) => void, props?: any) {
  return { rerender(nextProps?: any) {}, unmount() {} };
}

// Return [value, setValue]. setValue takes a value or an updater function.
function useState(initial: any): [any, (action: any) => void] {
  return [initial, () => {}];
}

// Run effect after the render. It may return a cleanup function.
function useEffect(effect: () => void | (() => void), deps?: any[]): void {}

// Return the same { current } object on every render.
function useRef(initial: any): { current: any } {
  return { current: initial };
}

// Return the cached value while deps are unchanged.
function useMemo(factory: () => any, deps?: any[]): any {
  return factory();
}
`,
    solution: `// The component that is rendering right now. Hooks read it.
let current = null;

function depsChanged(next, prev) {
  return next.length !== prev.length || next.some((d, i) => !Object.is(d, prev[i]));
}

// The slot for this hook call: matched by position, and the type must agree.
function nextSlot(type, create) {
  const inst = current;
  if (!inst) throw new Error('Hooks can only be called inside a component');
  const i = inst.index++;
  if (inst.rendered) {
    const slot = inst.hooks[i];
    if (!slot) throw new Error('Rendered more hooks than the last render');
    if (slot.type !== type) throw new Error('Hooks must run in the same order every render');
    return slot;
  }
  const slot = create();
  slot.type = type;
  inst.hooks[i] = slot;
  return slot;
}

function render(inst) {
  inst.dirty = false;
  inst.index = 0;
  current = inst;
  try {
    inst.Component(inst.props);
  } finally {
    current = null;
  }
  if (inst.rendered && inst.index !== inst.hooks.length) throw new Error('Rendered fewer hooks than the last render');
  inst.rendered = true;
  commit(inst);
}

// After the render: every old cleanup first, then every new effect, in order.
function commit(inst) {
  const due = inst.hooks.filter((s) => s.type === 'effect' && s.pending);
  for (const s of due) {
    if (s.cleanup) {
      const cleanup = s.cleanup;
      s.cleanup = undefined;
      cleanup();
    }
  }
  for (const s of due) {
    const { effect, deps } = s.pending;
    s.pending = null;
    s.deps = deps;
    s.ran = true;
    const result = effect();
    s.cleanup = typeof result === 'function' ? result : undefined;
  }
}

// Many sets in one tick, one render in a microtask.
function schedule(inst) {
  if (inst.scheduled) return;
  inst.scheduled = true;
  Promise.resolve().then(() => {
    inst.scheduled = false;
    if (inst.dirty && !inst.unmounted) render(inst);
  });
}

// Call Component(props) now, and return a handle for later renders.
function mount(Component, props) {
  const inst = { Component, props, hooks: [], index: 0, rendered: false, dirty: false, scheduled: false, unmounted: false };
  render(inst);
  return {
    rerender(nextProps) {
      if (inst.unmounted) return;
      if (nextProps !== undefined) inst.props = nextProps;
      render(inst);
    },
    unmount() {
      if (inst.unmounted) return;
      inst.unmounted = true;
      for (const s of inst.hooks) {
        if (s.type === 'effect' && s.cleanup) {
          const cleanup = s.cleanup;
          s.cleanup = undefined;
          cleanup();
        }
      }
    },
  };
}

// Return [value, setValue]. setValue takes a value or an updater function.
function useState(initial) {
  const inst = current;
  const slot = nextSlot('state', () => {
    const s = { value: typeof initial === 'function' ? initial() : initial };
    s.set = (action) => {
      if (inst.unmounted) return;
      s.value = typeof action === 'function' ? action(s.value) : action;
      inst.dirty = true;
      schedule(inst);
    };
    return s;
  });
  return [slot.value, slot.set];
}

// Run effect after the render. It may return a cleanup function.
function useEffect(effect, deps) {
  const slot = nextSlot('effect', () => ({ ran: false, deps: undefined, cleanup: undefined, pending: null }));
  const changed = !slot.ran || !deps || !slot.deps || depsChanged(deps, slot.deps);
  slot.pending = changed ? { effect, deps } : null;
}

// Return the same { current } object on every render.
function useRef(initial) {
  return nextSlot('ref', () => ({ box: { current: initial } })).box;
}

// Return the cached value while deps are unchanged.
function useMemo(factory, deps) {
  const slot = nextSlot('memo', () => ({ ready: false, deps: undefined, value: undefined }));
  if (!slot.ready || !deps || !slot.deps || depsChanged(deps, slot.deps)) {
    slot.value = factory();
    slot.deps = deps;
    slot.ready = true;
  }
  return slot.value;
}
`,
    parts: [
      {
        title: 'useState with batching',
        brief: [
          '`mount(Component, props)` calls `Component(props)` at once and returns `{ rerender(props), unmount() }`. `useState(initial)` returns `[value, setValue]`; the initial value may be a function, called only once. `setValue` takes a value or an updater function. Many sets in one tick cause exactly one re-render, in a microtask.',
        ],
        tests: [
          {
            name: 'uses the initial value once and passes props',
            code: `const seen = [];
function Counter(props) {
  const [count] = useState(props.start);
  seen.push(count);
}
const view = mount(Counter, { start: 3 });
view.rerender({ start: 9 });
expect(seen).toEqual([3, 3]);`,
          },
          {
            name: 'a function as the initial value runs once',
            code: `const init = spy(() => 42);
let shown;
function App() {
  const [value] = useState(init);
  shown = value;
}
const view = mount(App);
view.rerender();
view.rerender();
expect(shown).toBe(42);
expect(init.callCount).toBe(1);`,
          },
          {
            name: 'a set re-renders in a microtask, not at once',
            code: `const seen = [];
let setCount;
function Counter() {
  const [count, set] = useState(0);
  setCount = set;
  seen.push(count);
}
mount(Counter);
setCount(5);
expect(seen).toEqual([0]);
await flush();
expect(seen).toEqual([0, 5]);`,
          },
          {
            name: 'three sets in one tick cause one render',
            code: `const seen = [];
let setCount;
function Counter() {
  const [count, set] = useState(0);
  setCount = set;
  seen.push(count);
}
mount(Counter);
setCount(1);
setCount(2);
setCount(3);
await flush();
expect(seen).toEqual([0, 3]);`,
          },
          {
            name: 'two sets from the same render add only one',
            code: `const seen = [];
let api;
function Counter() {
  const [count, setCount] = useState(0);
  api = { count, setCount };
  seen.push(count);
}
mount(Counter);
api.setCount(api.count + 1);
api.setCount(api.count + 1);
await flush();
expect(seen).toEqual([0, 1]);`,
          },
          {
            name: 'two updaters in one tick add two',
            code: `const seen = [];
let setCount;
function Counter() {
  const [count, set] = useState(0);
  setCount = set;
  seen.push(count);
}
mount(Counter);
setCount((c) => c + 1);
setCount((c) => c + 1);
await flush();
expect(seen).toEqual([0, 2]);`,
          },
          {
            name: 'updates apply in the order they were called',
            code: `let shown;
let setCount;
function Counter() {
  const [count, set] = useState(0);
  setCount = set;
  shown = count;
}
mount(Counter);
setCount(5);
setCount((c) => c * 2);
setCount((c) => c + 1);
await flush();
expect(shown).toBe(11);
setCount((c) => c + 100);
setCount(7);
await flush();
expect(shown).toBe(7);`,
          },
          {
            name: 'the setter is the same function every render',
            code: `const setters = [];
function Counter() {
  const [, set] = useState(0);
  setters.push(set);
}
const view = mount(Counter);
view.rerender();
view.rerender();
expect(setters[1]).toBe(setters[0]);
expect(setters[2]).toBe(setters[0]);`,
          },
        ],
      },
      {
        title: 'Add useEffect and cleanup',
        brief: [
          '`useEffect(effect, deps)` runs `effect` after the render finishes, never during it. No `deps`: after every render. `[]`: once. A list: after the first render and whenever an item changes by `Object.is`. A function returned by the effect is its cleanup: run it before the next effect, all cleanups before any new effect, and on unmount.',
        ],
        tests: [
          {
            name: 'an effect runs after the render, not during it',
            code: `const log = [];
function App() {
  log.push('render start');
  useEffect(() => {
    log.push('effect');
  });
  log.push('render end');
}
mount(App);
await flush();
expect(log).toEqual(['render start', 'render end', 'effect']);`,
          },
          {
            name: 'no deps runs after every render',
            code: `const fx = spy();
function App() {
  useEffect(() => {
    fx();
  });
}
const view = mount(App);
await flush();
view.rerender();
view.rerender();
await flush();
expect(fx.callCount).toBe(3);`,
          },
          {
            name: 'an empty array runs once',
            code: `const fx = spy();
function App() {
  useEffect(() => {
    fx();
  }, []);
}
const view = mount(App);
await flush();
view.rerender();
view.rerender();
await flush();
expect(fx.callCount).toBe(1);`,
          },
          {
            name: 'a list runs again only when an item changes',
            code: `const fx = spy();
function App(props) {
  useEffect(() => {
    fx(props.id);
  }, [props.id]);
}
const view = mount(App, { id: 1 });
await flush();
view.rerender({ id: 1 });
await flush();
view.rerender({ id: 2 });
await flush();
expect(fx.calls).toEqual([[1], [2]]);`,
          },
          {
            name: 'dependencies are compared with Object.is',
            code: `const fx = spy();
const box = {};
function App(props) {
  useEffect(() => {
    fx();
  }, [props.n, props.box]);
}
const view = mount(App, { n: NaN, box });
await flush();
view.rerender({ n: NaN, box });
await flush();
expect(fx.callCount).toBe(1);
view.rerender({ n: NaN, box: {} });
await flush();
expect(fx.callCount).toBe(2);`,
          },
          {
            name: 'the old cleanup runs before the new effect',
            code: `const log = [];
function App(props) {
  useEffect(() => {
    log.push('start ' + props.id);
    return () => {
      log.push('stop ' + props.id);
    };
  }, [props.id]);
}
const view = mount(App, { id: 1 });
await flush();
view.rerender({ id: 1 });
view.rerender({ id: 2 });
await flush();
expect(log).toEqual(['start 1', 'stop 1', 'start 2']);`,
          },
          {
            name: 'every cleanup runs before any new effect',
            code: `const log = [];
function App() {
  useEffect(() => {
    log.push('A on');
    return () => {
      log.push('A off');
    };
  });
  useEffect(() => {
    log.push('B on');
    return () => {
      log.push('B off');
    };
  });
}
const view = mount(App);
await flush();
view.rerender();
await flush();
expect(log).toEqual(['A on', 'B on', 'A off', 'B off', 'A on', 'B on']);`,
          },
          {
            name: 'unmount runs every cleanup exactly once',
            code: `const log = [];
function App() {
  useEffect(() => {
    return () => {
      log.push('a');
    };
  }, []);
  useEffect(() => {
    return () => {
      log.push('b');
    };
  });
}
const view = mount(App);
await flush();
view.unmount();
view.unmount();
expect(log).toEqual(['a', 'b']);`,
          },
        ],
      },
      {
        title: 'Add useRef and useMemo',
        brief: [
          '`useRef(initial)` returns the same `{ current }` object on every render; changing `current` never re-renders. `useMemo(factory, deps)` returns the cached value and calls `factory` again only when `deps` changed by `Object.is`. With no `deps` it recomputes every render. A closure in an effect with `[]` keeps its first render values.',
        ],
        tests: [
          {
            name: 'useRef starts with the initial value',
            code: `let box;
function App() {
  box = useRef('hi');
}
mount(App);
expect(box.current).toBe('hi');`,
          },
          {
            name: 'useRef is the same object every render',
            code: `const boxes = [];
function App() {
  boxes.push(useRef(0));
}
const view = mount(App);
view.rerender();
view.rerender();
expect(boxes[1]).toBe(boxes[0]);
expect(boxes[2]).toBe(boxes[0]);`,
          },
          {
            name: 'changing current does not re-render',
            code: `let renders = 0;
let box;
function App() {
  renders += 1;
  box = useRef(0);
}
mount(App);
box.current = 10;
await flush();
expect(renders).toBe(1);`,
          },
          {
            name: 'a ref keeps its value across renders',
            code: `const seen = [];
function App() {
  const box = useRef(0);
  box.current += 1;
  seen.push(box.current);
}
const view = mount(App);
view.rerender();
view.rerender();
expect(seen).toEqual([1, 2, 3]);`,
          },
          {
            name: 'useMemo reuses the value while deps match',
            code: `const factory = spy(() => ({ big: true }));
const values = [];
function App(props) {
  values.push(useMemo(factory, [props.n]));
}
const view = mount(App, { n: 1 });
view.rerender({ n: 1 });
expect(factory.callCount).toBe(1);
expect(values[1]).toBe(values[0]);`,
          },
          {
            name: 'useMemo recomputes when a dep changes',
            code: `const factory = spy(() => ({}));
const values = [];
function App(props) {
  values.push(useMemo(factory, [props.n]));
}
const view = mount(App, { n: 1 });
view.rerender({ n: 2 });
expect(factory.callCount).toBe(2);
expect(values[1]).not.toBe(values[0]);`,
          },
          {
            name: 'no deps recomputes, an empty array never does',
            code: `const always = spy(() => 1);
const once = spy(() => 2);
function App() {
  useMemo(always);
  useMemo(once, []);
}
const view = mount(App);
view.rerender();
view.rerender();
expect(always.callCount).toBe(3);
expect(once.callCount).toBe(1);`,
          },
          {
            name: 'an effect with [] is stale, a ref is current',
            code: `let setCount;
let stale;
let readLatest;
function App() {
  const [count, set] = useState(0);
  setCount = set;
  const latest = useRef(count);
  latest.current = count;
  useEffect(() => {
    stale = count;
    readLatest = () => latest.current;
  }, []);
}
mount(App);
await flush();
setCount(5);
await flush();
expect(stale).toBe(0);
expect(readLatest()).toBe(5);`,
          },
        ],
      },
      {
        title: 'Enforce the rules of hooks',
        brief: [
          'Hooks are matched by call order. A hook called outside a component render throws. If a later render calls a different kind of hook in a slot, more hooks, or fewer hooks than the first render, `rerender` throws. After a throw, hooks called outside a render must still throw. A set after unmount does nothing.',
        ],
        tests: [
          {
            name: 'hooks outside a component throw',
            code: `expect(() => useState(0)).toThrow();
expect(() => useEffect(() => {})).toThrow();
expect(() => useRef(0)).toThrow();
expect(() => useMemo(() => 1, [])).toThrow();
mount(() => {
  useState(0);
});
expect(() => useState(0)).toThrow();`,
          },
          {
            name: 'each hook call gets its own slot',
            code: `const seen = [];
let setFirst;
function App() {
  const [a, setA] = useState(1);
  const [b] = useState(2);
  setFirst = setA;
  seen.push([a, b]);
}
mount(App);
setFirst(10);
await flush();
expect(seen).toEqual([[1, 2], [10, 2]]);`,
          },
          {
            name: 'a different hook in the same slot throws',
            code: `function App(props) {
  if (props.flip) {
    useRef(0);
    useState(0);
  } else {
    useState(0);
    useRef(0);
  }
}
const view = mount(App, { flip: false });
expect(() => view.rerender({ flip: true })).toThrow();`,
          },
          {
            name: 'fewer hooks than the first render throws',
            code: `function App(props) {
  useState(0);
  if (!props.fewer) useRef(0);
}
const view = mount(App, { fewer: false });
expect(() => view.rerender({ fewer: true })).toThrow();`,
          },
          {
            name: 'more hooks than the first render throws',
            code: `function App(props) {
  useState(0);
  if (props.more) useRef(0);
}
const view = mount(App, { more: false });
expect(() => view.rerender({ more: true })).toThrow();`,
          },
          {
            name: 'a render that throws leaves no component behind',
            code: `function App(props) {
  useState(0);
  if (props.boom) throw new Error('boom');
}
const view = mount(App, { boom: false });
expect(() => view.rerender({ boom: true })).toThrow('boom');
expect(() => useState(0)).toThrow();`,
          },
          {
            name: 'a set after unmount does nothing',
            code: `let renders = 0;
let setCount;
function App() {
  const [, set] = useState(0);
  setCount = set;
  renders += 1;
}
const view = mount(App);
view.unmount();
setCount(1);
await flush();
expect(renders).toBe(1);`,
          },
        ],
      },
    ],
    hints: [
      'Keep a module variable for the component that is rendering. Set it before calling the component and clear it after, even when the component throws. Each hook call takes the next slot from that component, by an index that restarts at 0 every render.',
      'A set call should change the stored value right away (applying an updater to the latest stored value), mark the component dirty, and schedule one microtask render if none is waiting. Do not re-render inside the setter.',
      'After a render, collect the effects that must run. Run all their old cleanups first, then all the new effects, saving each returned function. Store the deps only when the effect actually runs, and compare with Object.is.',
    ],
  },

  selfCheck: {
    points: [
      'I can say why setCount(count + 1) twice adds only 1 and setCount(c => c + 1) twice adds 2.',
      'I can explain why a state change inside one handler does not show up until the next render.',
      'I can describe what an empty, missing and filled dependency array each do.',
      'I can give the order of cleanup and effect when a dependency changes, and on unmount.',
      'I can explain a stale closure in a timer or effect and name three fixes.',
      'I can say when useMemo, useCallback and React.memo are wasted.',
      'I can explain why hooks cannot be called inside an if statement.',
    ],
    followUps: [
      'Why does StrictMode run effects twice in development, and what does it tell you about your cleanup?',
      'What happens to local state when you change the key of a component?',
      'When would you pick useRef over useState?',
      'Does useCallback stop a child from re-rendering? What else is needed?',
      'How would you fix an interval that reads an old count without adding count to its dependencies?',
    ],
  },
};

export default lesson;
