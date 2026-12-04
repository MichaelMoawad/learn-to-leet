// Timed quiz drill (SPEC 10.3) for module react-js-fundamentals, built on lesson testing-react. Follows
// the template in quiz-js-gotchas.ts. Every snippet here is Jest, JSX or Testing Library code, so none
// can run in the verifier: each answer was reasoned against Jest 29 and 30, React Testing Library 16,
// user-event 14 and jest-dom, with Jest's default config (no clearMocks, babel-jest hoisting).
// The lesson's own quizzes (queryBy on many matches, an unawaited user.click, an unawaited findBy)
// are not repeated.
// Copy rules: our own words, UK English, no company or test platform names, no em or en dashes.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'quiz-testing-react',
  title: 'Quiz: testing React',
  module: 'react-js-fundamentals',
  topic: 'Jest and Testing Library',
  difficulty: 'medium',
  minutes: 12,
  lesson: 'testing-react',
  problem: {
    statement: [
      'Ten multiple-choice questions in 12 minutes on testing React with Jest and Testing Library: query variants and priority, roles and accessible names, `userEvent` versus `fireEvent`, fake timers, `act` warnings, mocks, async assertions, matchers and what a test should not care about.',
      'Snippets assume Jest 29 or 30 with its default config, React Testing Library 16, user-event 14 and the jest-dom matchers. Read each one as a whole test file unless it says otherwise.',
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
        question: 'Given this render, which assertion passes?',
        code: `render(
  <>
    <button aria-label="Close dialog">X</button>
    <button hidden>Save</button>
  </>
);`,
        options: [
          "expect(screen.getByRole('button', { name: 'X' })).toBeInTheDocument()",
          "expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()",
          "expect(screen.getAllByRole('button')).toHaveLength(2)",
          "expect(screen.queryAllByRole('button', { name: 'Delete' })).toBeNull()",
          "expect(screen.getByText('Save')).not.toBeInTheDocument()",
        ],
        answer: 1,
        explain:
          'Role queries skip elements hidden from assistive tech unless you pass `hidden: true`, so the Save button is not found and `queryBy` gives `null`. The other button is named by its `aria-label`, not its text. `queryAllBy` returns `[]`, never `null`, and `getByText` does find hidden elements.',
      },
      {
        question:
          'With real timers, the results appear 1.5 seconds after the `Search` component mounts. What does `await screen.findByText(\'3 results\')` do with its defaults?',
        options: [
          'Resolves after about 1.5 seconds',
          'Fails at 5 seconds, when the Jest test times out',
          'Rejects after about 1 second with "Unable to find an element"',
          'Resolves at once, because findBy waits for pending requests',
        ],
        answer: 2,
        explain:
          '`findBy` is `getBy` inside `waitFor`, which retries every 50 ms and on DOM changes, then gives up at 1000 ms with the last error. The Jest test timeout is 5000 ms, but `waitFor` stops first. Raise it with the third argument: `findByText(\'3 results\', {}, { timeout: 2000 })`.',
      },
      {
        question: 'A component renders this button. Which query does the Testing Library guidance prefer?',
        code: `<button className="btn-primary" data-testid="save">Save</button>`,
        options: [
          "container.querySelector('.btn-primary')",
          "screen.getByTestId('save')",
          "screen.getByText('Save')",
          "screen.getByRole('button', { name: 'Save' })",
        ],
        answer: 3,
        explain:
          'Role first: it finds the element the way users and screen readers do, and fails if it stops being a real button or loses its name. `getByText` would also match a clickable `div`. A test id is the last resort, and a class name is a styling detail that breaks on a harmless refactor.',
      },
      {
        question: 'Does this test pass?',
        code: `test('types a name', async () => {
  const onChange = jest.fn();
  const user = userEvent.setup();
  render(<input aria-label="Name" onChange={onChange} />);
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Ada');
  expect(onChange).toHaveBeenCalledTimes(1);
});`,
        options: [
          'Yes, it passes',
          'It passes, but logs an act warning',
          'No: onChange was called 3 times',
          'No: onChange was never called, because the input needs focus first',
        ],
        answer: 2,
        explain:
          '`user.type` clicks the field, then presses each key with its full set of events, so React runs `onChange` once per letter. `fireEvent.change(input, { target: { value: \'Ada\' } })` would fire one change, which is why it is quicker to write but further from what a user does.',
      },
      {
        question: "This test fails with \"Exceeded timeout of 5000 ms\". What's wrong?",
        code: `beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('saves', async () => {
  const user = userEvent.setup();
  render(<SaveButton />);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});`,
        options: [
          'userEvent waits on setTimeout between actions, and the fake clock never moves',
          'Fake timers stop React from rendering',
          'The click must be wrapped in act',
          'jest.useFakeTimers has to be called inside the test',
        ],
        answer: 0,
        explain:
          'Even with no delay set, user-event 14 waits on a `setTimeout` after each action, and a frozen clock never fires it, so the `await` hangs. Pass `userEvent.setup({ advanceTimers: jest.advanceTimersByTime })`. React renders fine on fake timers, and userEvent already wraps its events in `act`.',
      },
      {
        question: 'This test logs "An update to Toast inside a test was not wrapped in act(...)". Which change fixes it?',
        code: `test('hides the toast after 3 seconds', () => {
  jest.useFakeTimers();
  render(<Toast message="Saved" />);
  jest.advanceTimersByTime(3000);
  expect(screen.queryByText('Saved')).not.toBeInTheDocument();
});`,
        options: [
          'Wrap the render in act',
          'Use jest.runAllTimers() instead',
          'Make the test async',
          'Wrap the advance: act(() => jest.advanceTimersByTime(3000))',
        ],
        answer: 3,
        explain:
          'The toast\'s timer callback sets state, and it runs inside `advanceTimersByTime`, outside any `act`. `render` already uses `act`, and `runAllTimers` fires the same callback the same way. Wrapping the advance in `act` flushes the update, so the warning goes and the DOM is current for the assertion.',
      },
      {
        question: 'The real `save` returns `\'saved\'`. What does this log?',
        code: `import { save } from './api';

jest.mock('./api');

const format = { upper: (s) => s.toUpperCase() };

test('three kinds of double', () => {
  jest.spyOn(format, 'upper');
  const onDone = jest.fn();
  console.log(save(), format.upper('ada'), onDone());
});`,
        options: [
          'saved ADA undefined',
          'undefined undefined undefined',
          'undefined ADA undefined',
          'An error: jest.mock must come before the import',
        ],
        answer: 2,
        explain:
          '`jest.mock` is hoisted above the imports, and with no factory every export becomes a `jest.fn()` returning `undefined`. `jest.spyOn` records calls but still runs the real method unless you add `mockReturnValue` or `mockImplementation`, and `mockRestore` puts the original back. A bare `jest.fn()` returns `undefined`.',
      },
      {
        question: '`getProfile(id)` returns whatever `loadUser` resolves or rejects with. What happens when this runs?',
        code: `import { getProfile } from './profile';
import { loadUser } from './api';

jest.mock('./api');

test('getProfile rejects a bad id', async () => {
  loadUser.mockResolvedValue({ name: 'Ada' }); // meant mockRejectedValue
  try {
    await getProfile(-1);
  } catch (error) {
    expect(error.message).toBe('Bad id');
  }
});`,
        options: [
          'It fails: no assertions were made',
          'It passes, though nothing was checked',
          'It fails: expected "Bad id"',
          'It times out',
        ],
        answer: 1,
        explain:
          'The promise resolves, the `catch` never runs, and a test with no failed assertion passes. `expect.assertions(1)` would catch it. Better still is `await expect(getProfile(-1)).rejects.toThrow(\'Bad id\')`, and the `await` matters: without it the test ends before that check settles.',
      },
      {
        question: 'Which of these assertions pass?',
        code: `const saved = { id: 1, tags: ['tea'], note: undefined };

expect(saved).toBe({ id: 1, tags: ['tea'], note: undefined }); // A
expect(saved).toEqual({ id: 1, tags: ['tea'] }); // B
expect(saved).toStrictEqual({ id: 1, tags: ['tea'] }); // C`,
        options: ['B only', 'None of them', 'B and C', 'All three'],
        answer: 0,
        explain:
          '`toBe` uses `Object.is`, so two separate objects never match, however alike. `toEqual` compares recursively and ignores properties that are `undefined`. `toStrictEqual` counts them, as well as sparse array holes and class types, so C fails on `note`.',
      },
      {
        question: 'Each test passes on its own. Run together, the second fails. Why?',
        code: `const onSave = jest.fn();

test('saves once', async () => {
  const user = userEvent.setup();
  render(<Form onSave={onSave} />);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSave).toHaveBeenCalledTimes(1);
});

test('saves again', async () => {
  const user = userEvent.setup();
  render(<Form onSave={onSave} />);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSave).toHaveBeenCalledTimes(1);
});`,
        options: [
          'The first form is still on the page, so getByRole finds two buttons',
          'userEvent.setup shares its state across tests',
          'Tests in one file run in parallel',
          'onSave keeps its call from the first test, because Jest does not clear mocks by default',
        ],
        answer: 3,
        explain:
          'Testing Library unmounts and empties the DOM after every test, but a shared mock keeps its calls. Set `clearMocks: true`, call `jest.clearAllMocks()` in `beforeEach`, or create the mock inside each test. `toHaveBeenCalledWith` would have passed, since any one matching call is enough.',
      },
    ],
  },
  selfCheck: {
    points: [
      'I can say which query variant to use to assert something is absent, and what the All variants return with no match.',
      'I know findBy and waitFor retry every 50 ms for 1000 ms, and how to raise the timeout.',
      'I can explain how getByRole works out an accessible name and why it skips hidden elements.',
      'I can say why userEvent.type fires onChange once per key and fireEvent.change fires it once.',
      'I can set up userEvent with fake timers and say which timer calls need act.',
      'I can tell jest.fn, jest.spyOn and jest.mock apart, and explain why jest.mock is hoisted.',
      'I can write an async assertion that cannot pass by accident.',
      'I can tell toBe, toEqual and toStrictEqual apart, and keep mocks from leaking between tests.',
    ],
    followUps: [
      'Why can a jest.mock factory only use outside variables whose names start with mock?',
      'How would you test that a loading spinner appears and then goes away?',
      'When would you reach for fireEvent over userEvent on purpose?',
      'What is the difference between clearMocks, resetMocks and restoreMocks?',
      'How would you test a component that reads from a context provider?',
    ],
  },
};

export default drill;
