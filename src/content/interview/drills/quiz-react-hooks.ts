// Timed quiz drill (SPEC 10.3) for module react-js-fundamentals, built on lesson react-hooks. Follows
// the template in quiz-js-gotchas.ts. Every snippet here is React, so none can run: each was reasoned
// through against React 18 and 19 with createRoot. Where development and production or React versions
// differ, the question says which.
// Copy rules: our own words, UK English, no company or test platform names, no em or en dashes.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'quiz-react-hooks',
  title: 'Quiz: React hooks',
  module: 'react-js-fundamentals',
  topic: 'Hooks and rendering',
  difficulty: 'medium',
  minutes: 12,
  lesson: 'react-hooks',
  problem: {
    statement: [
      'Ten multiple-choice questions in 12 minutes on how React renders: batching, updater functions, stale closures, effect order and cleanup, StrictMode, memoising, refs, keys and the rules of hooks.',
      'Assume React 18 or 19 with `createRoot`, no StrictMode and no React Compiler, unless a question says otherwise. Where behaviour differs between development and production, the question says which it means.',
      'Turn on negative marking to practise the real thing: a wrong answer costs a quarter of a mark, so skip what you would only be guessing.',
    ],
    examples: [],
    constraints: ['10 questions, 12 minutes, pass mark 70 percent.', 'Each answer shows its explanation at once.'],
  },
  workspace: {
    kind: 'quiz',
    minutes: 12,
    passPercent: 70,
    questions: [
      {
        question:
          "`fetchName()` resolves to `'Ada'` after a network request. Not counting the first render, how many times does `Profile` render after one click?",
        code: `function Profile() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const data = await fetchName();
    setName(data);
    setLoading(false);
  }

  return <button onClick={load}>{loading ? '...' : name}</button>;
}`,
        options: ['1', '2', '3', '4'],
        answer: 1,
        explain:
          '`setLoading(true)` renders once before the `await`. Since React 18, updates are batched everywhere, including after an `await` or inside a timeout, so `setName` and `setLoading(false)` share one render. Before React 18, or with the legacy `ReactDOM.render`, only updates inside React event handlers were batched, so the two calls after the `await` gave 3.',
      },
      {
        question: 'After one click, what does the button show?',
        code: `function Settings() {
  const [user, setUser] = useState({ name: 'Ada', age: 29 });

  function save() {
    setUser({ ...user, name: 'Bo' });
    setUser({ ...user, age: 30 });
  }

  return <button onClick={save}>{user.name}, {user.age}</button>;
}`,
        options: ['Bo, 30', 'Bo, 29', 'Ada, 29', 'Ada, 30'],
        answer: 3,
        explain:
          "Both calls spread the same `user` from this render's snapshot, so the second object still has `name: 'Ada'` and replaces the first. To build on the queued value, use updater functions: `setUser(u => ({ ...u, name: 'Bo' }))`. Each updater receives the result of the one before.",
      },
      {
        question: 'What does the paragraph show after 5 seconds?',
        code: `function Ticker() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setCount(count + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <p>{count}</p>;
}`,
        options: ['5', '10', '1', '0'],
        answer: 2,
        explain:
          'The effect runs once, so its interval closes over the first render, where `count` is 0. Every tick sets 1 again, and React skips a render when the value has not changed. Use `setCount(c => c + 1)` and keep the empty array. Even in StrictMode the cleanup clears the first interval, so it is never 10.',
      },
      {
        question: '`Child` mounts with `id` 1, then its parent re-renders it with `id` 2. Without StrictMode, what is logged, in order?',
        code: `function Child({ id }) {
  useEffect(() => {
    console.log('effect', id);
    return () => console.log('cleanup', id);
  }, [id]);

  console.log('render', id);
  return null;
}`,
        options: [
          'render 1, effect 1, render 2, cleanup 1, effect 2',
          'render 1, effect 1, cleanup 1, render 2, effect 2',
          'render 1, effect 1, render 2, cleanup 2, effect 2',
          'render 1, effect 1, render 2, effect 2, cleanup 1',
        ],
        answer: 0,
        explain:
          'The body logs during render, and effects run only after the new render is committed. Then React runs the **previous** cleanup, which closed over `id` 1, and only then the new effect. Cleanup never runs before the next render, and it never sees the new props.',
      },
      {
        question:
          'In development with StrictMode, a chat screen runs `useEffect(() => { connect(roomId); }, [roomId])` and returns no cleanup. What happens on mount, and what is the fix?',
        options: [
          'One connection: StrictMode only runs class lifecycles twice',
          'Two connections stay open; return a cleanup that disconnects',
          'Two connections; remove StrictMode, as production does the same',
          'One connection, because an effect runs once per dependency value',
        ],
        answer: 1,
        explain:
          'In development, StrictMode runs effect, cleanup, effect on mount to expose a missing cleanup. With none, two connections stay open. Production runs it once, but the same leak appears whenever `roomId` changes or the screen unmounts, so the real fix is `return () => disconnect(roomId)`.',
      },
      {
        question: 'After three clicks on the button, how many more times is `Chart render` logged?',
        code: `const Chart = React.memo(function Chart({ options }) {
  console.log('Chart render');
  return <canvas />;
});

function Dashboard() {
  const [tick, setTick] = useState(0);
  return (
    <>
      <button onClick={() => setTick(t => t + 1)}>{tick}</button>
      <Chart options={{ color: 'red' }} />
    </>
  );
}`,
        options: ['3', '0', '1', '6'],
        answer: 0,
        explain:
          "`React.memo` compares each prop with `Object.is`, and `{ color: 'red' }` is a new object on every render of `Dashboard`, so the check fails every time. Move the object outside the component or wrap it in `useMemo`. The React Compiler would memoise it for you.",
      },
      {
        question: 'Which of these is wasted memoisation?',
        options: [
          'useMemo on filtering 10,000 rows that only change when the query does',
          'useCallback on a function listed in a child effect dependency array',
          'useMemo on an options object passed to a React.memo child',
          'useCallback on a handler passed straight to a plain button',
        ],
        answer: 3,
        explain:
          "A DOM element such as a plain `button` never skips a render by comparing props, so a stable handler saves nothing and the cache costs a little. `useCallback(fn, deps)` is just `useMemo(() => fn, deps)`: both pay off only when the work is expensive or something compares the result, such as `React.memo` or a dependency array.",
      },
      {
        question: 'Which statement about `useRef` is true?',
        options: [
          'Changing ref.current re-renders the component once per event',
          'Changing ref.current never re-renders, so a ref shown in JSX goes stale',
          'A ref goes back to its initial value on every render',
          'ref.current takes its new value on the next render, like state',
        ],
        answer: 1,
        explain:
          'A ref is a box that survives renders, and writing `.current` is instant but never schedules a render. Show it in JSX and the screen lags until something else re-renders. React advises not reading or writing `.current` during render, apart from lazy setup, so keep refs for interval ids, DOM nodes and latest values.',
      },
      {
        question: 'The Guest counter is clicked 3 times, then `isAdmin` becomes true. What does the button show?',
        code: `function Counter({ label }) {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(c => c + 1)}>
      {label}: {count}
    </button>
  );
}

function Panel({ isAdmin }) {
  return isAdmin ? <Counter label="Admin" /> : <Counter label="Guest" />;
}`,
        options: ['Admin: 3', 'Admin: 0', 'Guest: 3'],
        answer: 0,
        explain:
          'State belongs to a position in the tree, not to a line of JSX. Both branches put a `Counter` in the same place, so React keeps its state and only updates `label`. To reset it, give each a different `key`, such as `key={isAdmin ? "admin" : "guest"}`, so React unmounts one and mounts the other.',
      },
      {
        question: 'Which of these breaks the rules of hooks?',
        options: [
          'Calling a custom hook, useAuth, inside another custom hook',
          'Calling use(ThemeContext) inside an if block, in React 19',
          'Calling useState after an early return such as if (!user) return null',
          'Putting an if statement inside a useEffect callback',
        ],
        answer: 2,
        explain:
          'React matches hooks to slots by call order, so a hook after an early return runs on some renders and not others, and React usually throws about rendering more or fewer hooks. Hooks may call hooks, conditions inside an effect are fine, and React 19 `use` is the one hook allowed inside conditions.',
      },
    ],
  },
  selfCheck: {
    points: [
      'I can say which updates React 18 batches that React 17 did not.',
      'I can explain why spreading state twice in one handler loses the first change.',
      'I can fix an interval that reads an old value without adding it to the dependencies.',
      'I can give the order of render, cleanup and effect when a dependency changes.',
      'I can explain what StrictMode does to effects in development and what it reveals.',
      'I can say why a new object prop defeats React.memo, and when useCallback is wasted.',
      'I can say what belongs in a ref and why changing one does not update the screen.',
      'I can explain why two components in the same place share state, and how a key resets it.',
    ],
    followUps: [
      'When would you reach for useLayoutEffect instead of useEffect, and what does it cost?',
      'How does flushSync change batching, and when is it worth using?',
      'Would you reset a form with a key or with an effect that clears its state? Why?',
      'What does the React Compiler change about when you write useMemo and useCallback yourself?',
    ],
  },
};

export default drill;
