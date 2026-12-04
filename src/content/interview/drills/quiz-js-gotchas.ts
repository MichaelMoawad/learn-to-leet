// Sample drill with a QUIZ workspace (SPEC 10.3). Use it as the template for the timed theory quizzes
// in module react-js-fundamentals.
//
// Shape:
// - `workspace.questions`: exactly 10. Mix about half "what does this log?" with half conceptual
//   questions. Test edge cases, not trivia: the things a front-end take-home theory quiz asks.
// - `minutes` 5 to 30 (10 to 15 for this module), `passPercent` 50 to 100 (70 here). The drill's own
//   `minutes` matches the timer.
// - `options`: 2 to 5, unique, plain text (no backticks, bold or links: they render as text). The
//   distractors are the answers people really give, not filler. Vary which index is right.
// - `explain`: 15 to 60 words, shown straight after Check. Say why the answer is right and why the
//   tempting wrong answer is wrong. Markdown is fine here.
// - `verify: 'logs'` on every "what does this log?" question written in plain JS. check-content runs
//   the code as a classic (sloppy mode) script in Node and requires the logged lines, each formatted
//   as Node's console.log prints it (arrays as `[ 1, 2 ]`, strings inside arrays in single quotes),
//   joined by ", ", to equal `options[answer]` exactly. An uncaught error adds its name, such as
//   "ReferenceError", as a line. On a mismatch it prints what the code really logged. JSX, TS and
//   React snippets cannot run: leave `verify` off and reason them through twice.
// - `selfCheck`: required in this module. 4 to 8 "I can..." points and 3 to 5 follow-ups.
// - `lesson`: the lesson slug that teaches the ideas.
// - Copy rules: our own words, UK English, no company or test platform names, no em or en dashes.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'quiz-js-gotchas',
  title: 'Quiz: JavaScript gotchas',
  module: 'react-js-fundamentals',
  topic: 'JavaScript edge cases',
  difficulty: 'medium',
  minutes: 12,
  lesson: 'js-gotchas',
  problem: {
    statement: [
      'Ten multiple-choice questions in 12 minutes, the kind a front-end take-home test opens with. They probe the corners of the language: coercion, `typeof`, `NaN`, hoisting, closures in loops, `this`, copies, sorting and floating point.',
      'Snippets run as a classic script, not a module. Where a snippet logs more than once, each option joins the lines with commas, and values look as Node prints them. An uncaught error shows as its name, such as `TypeError`.',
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
        question: 'What does this log?',
        code: "console.log(['1', '7', '11'].map(parseInt));",
        options: ['[ 1, 7, 11 ]', '[ 1, NaN, NaN ]', '[ 1, NaN, 3 ]', "[ '1', '7', '11' ]"],
        answer: 2,
        explain:
          "`map` calls its callback with the value, the index and the array, and `parseInt` reads the index as a radix. Radix 0 means base 10, radix 1 is invalid so you get `NaN`, and `'11'` in base 2 is 3. Use `map(Number)` or pass the radix yourself.",
        verify: 'logs',
      },
      {
        question: 'Which of these comparisons is `false`?',
        options: ['null == undefined', "0 == ''", "'0' == false", 'null == 0'],
        answer: 3,
        explain:
          "Loose equality treats `null` as equal only to `undefined` and itself, so `null == 0` is false and `null == undefined` is true. The other two convert both sides to numbers, and `''`, `'0'` and `false` all become 0. Confusingly, `null >= 0` is true, because relational operators do turn `null` into 0.",
      },
      {
        question: 'What does this log, in order?',
        code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
for (let j = 0; j < 3; j++) {
  setTimeout(() => console.log(j), 0);
}`,
        options: ['0, 1, 2, 0, 1, 2', '3, 3, 3, 0, 1, 2', '3, 3, 3, 3, 3, 3', '2, 2, 2, 0, 1, 2'],
        answer: 1,
        explain:
          '`var` is function scoped, so all three callbacks close over one `i`, which is already 3 when the first timer fires. A `let` in a `for` head gets a fresh binding for every iteration, so each callback keeps its own `j`.',
        verify: 'logs',
      },
      {
        question: 'Which check is true only when `value` is the number `NaN`?',
        options: ['value === NaN', 'Number.isNaN(value)', 'isNaN(value)', "typeof value === 'NaN'"],
        answer: 1,
        explain:
          "`NaN` is the only value not equal to itself, so `=== NaN` is always false. The global `isNaN` converts first, so `isNaN('hello')` is true. `Number.isNaN` does no conversion and is true only for `NaN`, as is `Object.is(value, NaN)`. And `typeof NaN` is `'number'`.",
      },
      {
        question: 'What does this log? An uncaught error shows as its name.',
        code: `console.log(a);
var a = 1;
console.log(b);
let b = 2;`,
        options: ['undefined, ReferenceError', 'undefined, undefined', '1, 2', 'ReferenceError'],
        answer: 0,
        explain:
          'Both declarations are hoisted, but differently. `var a` starts as `undefined`, so the first log prints that. `let b` exists from the top of the scope but cannot be read before its line runs. That gap is the temporal dead zone, and reading `b` in it throws a `ReferenceError`.',
        verify: 'logs',
      },
      {
        question: 'Which of these is `true`?',
        options: ["typeof null === 'null'", "typeof [] === 'array'", "typeof NaN === 'nan'", "typeof function () {} === 'function'"],
        answer: 3,
        explain:
          "Functions are the one kind of object `typeof` names separately. `typeof null` is `'object'`, a bug from the first version kept for compatibility. Arrays are `'object'` too, so use `Array.isArray`, and `NaN` is a `'number'`.",
      },
      {
        question: 'This runs as a classic script, not a module. What does it log?',
        code: `const counter = {
  count: 10,
  regular() {
    return this.count;
  },
  arrow: () => this.count,
};
console.log(counter.regular(), counter.arrow());`,
        options: ['10 10', 'undefined 10', '10 undefined', 'TypeError'],
        answer: 2,
        explain:
          'Called as `counter.regular()`, a method gets `counter` as `this`. An arrow function has no `this` of its own: it uses the one where it was written, here the top of a classic script, which is the global object, and that has no `count`. In an ES module that `this` is `undefined`, so it would throw.',
        verify: 'logs',
      },
      {
        question: '`[10, 9, 1, 100].sort()` returns `[1, 10, 100, 9]`. Which call sorts these numbers in ascending order?',
        options: ['sort((a, b) => a > b)', 'sort((a, b) => a - b)', 'sort(Number)', 'sort().reverse()'],
        answer: 1,
        explain:
          "With no comparator, `sort` turns items into strings and compares those, so `'100'` comes before `'9'`. A comparator must return a negative number, zero or a positive number. `a > b` returns a boolean, never negative, so its result is unreliable. `sort` also changes the array in place.",
      },
      {
        question: 'What does this log?',
        code: `const original = { name: 'Ada', tags: ['admin'] };
const copy = { ...original };
copy.name = 'Bo';
copy.tags.push('editor');
console.log(original.name, original.tags.length);`,
        options: ['Ada 1', 'Bo 2', 'Bo 1', 'Ada 2'],
        answer: 3,
        explain:
          'Spread copies the top level only. `name` holds a string, so changing it on the copy leaves the original alone. `tags` is the same array in both objects, so pushing through the copy changes the original too. `structuredClone(original)` would copy the nested array as well.',
        verify: 'logs',
      },
      {
        question: '`0.1 + 0.2 === 0.3` is `false`. Why, and what should a checkout total do about it?',
        options: [
          'Neither 0.1 nor 0.2 has an exact binary form, so the sum is slightly off; keep prices as whole pence',
          'It is a bug in one engine; other engines return true',
          'Triple equals compares numbers by reference; double equals fixes it',
          'The sum overflows; store decimal prices as BigInt',
        ],
        answer: 0,
        explain:
          'Numbers are 64-bit binary floating point, where 0.1 and 0.2 have no exact form, so the sum is `0.30000000000000004` in every engine. For money, keep whole pence or cents as integers and format only for display. `BigInt` holds no fractions at all.',
      },
    ],
  },
  selfCheck: {
    points: [
      "I can explain why ['1', '7', '11'].map(parseInt) does not give back three numbers.",
      'I can say how == converts its operands and why null == 0 is false.',
      'I can explain why var in a loop shares one binding and let makes one per iteration.',
      'I can tell === NaN, isNaN and Number.isNaN apart.',
      'I can explain hoisting and the temporal dead zone for var, let and function declarations.',
      'I can say what this is inside an arrow function and inside a method.',
      'I can tell a shallow copy from a deep one and say what structuredClone cannot copy.',
      'I can explain why 0.1 + 0.2 is not 0.3 and how to store money instead.',
    ],
    followUps: [
      'How would you write deepClone yourself, and what goes wrong with circular references?',
      'What does this refer to in a class method passed straight to addEventListener, and how do you fix it?',
      'Is there ever a good reason to use == on purpose?',
      'How does the default sort compare items, and what does toSorted change?',
    ],
  },
};

export default drill;
