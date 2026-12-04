// Timed quiz drill (SPEC 10.3) on React Native, following the template in quiz-js-gotchas.ts.
// None of the snippets can run in Node (JSX or react-native imports), so `verify` is off and every
// answer was reasoned through by hand against current React Native (new architecture by default).
// Builds on lesson react-native-essentials without repeating its two step quizzes.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'quiz-react-native',
  title: 'Quiz: React Native',
  module: 'react-js-fundamentals',
  topic: 'React Native',
  difficulty: 'medium',
  minutes: 12,
  lesson: 'react-native-essentials',
  problem: {
    statement: [
      'Ten multiple-choice questions in 12 minutes on the React Native corners a front-end theory quiz likes: the new architecture, FlatList props, flexbox defaults that differ from the web, text styles, StyleSheet, Platform, the native animation driver and the JS thread.',
      'Snippets are JSX and cannot be run here, so read them as React Native, not as a web page. Many wrong answers are what a web habit would predict.',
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
        question: 'The outer View is 200 tall. How are the two boxes laid out?',
        code: `<View style={{ height: 200, borderWidth: 1 }}>
  <View style={{ height: 150, backgroundColor: 'tomato' }} />
  <View style={{ height: 150, backgroundColor: 'teal' }} />
</View>`,
        options: [
          'Side by side in a row, each 150 tall',
          'Stacked, each shrunk to 100 so both fit',
          'Stacked at full width, each 150 tall, so the second runs 100 past the bottom edge',
          'Stacked, each 150 tall, and the parent grows to 300 to fit them',
        ],
        answer: 2,
        explain:
          "Every View is a flex container with `flexDirection: 'column'`, so the boxes stack, and `alignItems: 'stretch'` makes them full width. `flexShrink` defaults to 0, not 1 as on the web, so neither box shrinks. The parent's fixed height wins, and the second box overflows by 100.",
      },
      {
        question: 'How does the word `world` render?',
        code: `<View style={{ padding: 16 }}>
  <Text style={{ color: 'crimson', fontSize: 20 }}>
    Hello <Text style={{ fontWeight: 'bold' }}>world</Text>
  </Text>
</View>`,
        options: [
          'Inline after Hello, crimson, size 20 and bold',
          'Inline after Hello, bold, but at the default size and colour',
          'On its own line below Hello, bold, at the default size and colour',
          'On its own line below Hello, crimson, size 20 and bold',
        ],
        answer: 0,
        explain:
          'Text nested inside Text is the one place React Native styles inherit, so the inner Text takes crimson and 20 from its parent and adds bold. Nested Text is laid out inline as part of the same paragraph, not as a flex child, so it does not stack in a column.',
      },
      {
        question: 'Which statement about the new architecture is true?',
        options: [
          'JSI is the new JavaScript engine that replaced JavaScriptCore',
          'Through JSI, JS holds references to native objects and calls their methods directly, with no JSON, and synchronously when needed',
          'Fabric runs your components on the UI thread, so a busy JS thread can no longer drop frames',
          'Bridgeless mode means native modules are gone and everything is written in JS',
        ],
        answer: 1,
        explain:
          'JSI is a C++ interface, not an engine: Hermes is the default engine. TurboModules are native modules on JSI, typed by a spec that Codegen turns into native interfaces. Fabric is the renderer, and your JS still runs on the JS thread. Bridgeless removes the legacy bridge, not native code. The new architecture is the default since 0.76.',
      },
      {
        question: 'What does `StyleSheet.create` do in current React Native?',
        options: [
          'Sends the styles to native once and returns numeric IDs, which makes rendering faster',
          'Converts the styles to class names, like CSS modules',
          'Turns on style inheritance for every View inside the component',
          'Returns your object as it is; the gain is type checking and building the styles once, outside render',
        ],
        answer: 3,
        explain:
          'Early versions registered styles and returned numeric IDs, which is where the speed claim comes from. Now `create` returns the object you pass, freezing each style in development. Its value is typed style names, autocomplete and one object made once at module level instead of new literals on every render.',
      },
      {
        question: 'There is no `keyExtractor`. Rows can be reordered, and each row keeps its own expanded state. What keys does the list use?',
        code: `const people = [
  { uuid: 'u-81', name: 'Ada' },
  { uuid: 'u-17', name: 'Bo' },
];

<FlatList
  data={people}
  renderItem={({ item }) => <PersonRow person={item} />}
/>`,
        options: [
          'uuid, because it is the only unique string on each item',
          'The index, so after a reorder the expanded state stays with the position, not the person',
          'None: FlatList throws until you add a keyExtractor',
          'The whole item, serialised to JSON',
        ],
        answer: 1,
        explain:
          'The default `keyExtractor` tries `item.key`, then `item.id`, then falls back to the index. Nothing reads `uuid`. Index keys break when rows move: React keeps the component at each position, so its state follows the slot rather than the person. Pass `keyExtractor={(item) => item.uuid}`.',
      },
      {
        question: 'Why does FlatList have an `extraData` prop?',
        options: [
          'To pass extra props through to every renderItem call',
          'To render more rows ahead of the scroll position',
          'The list is a PureComponent, so anything the rows depend on outside data, such as a selected id, must be passed in for the list to re-render',
          'To hold the content for the list header and footer',
        ],
        answer: 2,
        explain:
          "FlatList re-renders only when its props change shallowly. If rows read parent state such as `selectedId` while `data` is the same array, pass `extraData={selectedId}`. An inline `renderItem` is a new function every render, which often hides the bug, but do not rely on it. `renderItem` never receives `extraData` itself.",
      },
      {
        question: "Which statement about FlatList's rendering props is true?",
        options: [
          'windowSize is in viewport heights: the default 21 renders the screen plus about ten screens above and ten below',
          'windowSize is the number of rows kept mounted at once',
          'Rows from initialNumToRender unmount as soon as they scroll out of the window',
          'FlatList cannot virtualise at all without getItemLayout',
        ],
        answer: 0,
        explain:
          '`windowSize` counts screens, not rows: a smaller value saves memory but risks blank areas on fast scrolls. The first `initialNumToRender` rows are never unmounted, so scrolling back to the top is instant. `getItemLayout` is optional; it skips measuring and lets `scrollToIndex` reach rows never rendered.',
      },
      {
        question: 'The folder holds `Card.native.js` and `Card.js`. On Android, which file does the import load, and what is `gap`?',
        code: `import { Platform } from 'react-native';
import Card from './Card';

const gap = Platform.select({ native: 16, android: 12, default: 8 });`,
        options: ['Card.js, and gap is 8', 'Card.native.js, and gap is 16', 'Card.js, and gap is 12', 'Card.native.js, and gap is 12'],
        answer: 3,
        explain:
          'Metro tries the platform file first, `Card.android.js`, then `Card.native.js`, then `Card.js`, so the native file wins on both phones. `Platform.select` ranks keys the same way: the exact platform beats `native`, which beats `default`. `Card.js` is left for web builds.',
      },
      {
        question: 'The sort takes about 400 ms. While it runs, which of these keeps moving smoothly?',
        code: `<Pressable
  onPress={() => {
    // About 400 ms of work on a big array
    setRows([...rows].sort(byScore));
  }}
>
  <Text>Sort</Text>
</Pressable>`,
        options: [
          'A spinner rotated by Animated.timing with useNativeDriver: false',
          'An opacity pulse run by Animated.timing with useNativeDriver: true',
          'A clock whose Text updates from setInterval every second',
          'All of them, because press handlers run on a background thread',
        ],
        answer: 1,
        explain:
          'Handlers, renders, timers and JS-driven animations share the one JS thread, so they all stall for 400 ms. With `useNativeDriver: true` the animation is handed to the UI thread when it starts and runs there frame by frame. Native scrolling keeps going too, though `onScroll` handlers wait.',
      },
      {
        question: 'What happens when `grow` runs?',
        code: `const width = useRef(new Animated.Value(100)).current;

const grow = () =>
  Animated.timing(width, {
    toValue: 300,
    duration: 250,
    useNativeDriver: true,
  }).start();

return <Animated.View style={{ width, height: 40 }} />;`,
        options: [
          'It fails with an error saying width is not supported by the native animated module',
          'The width animates smoothly on the UI thread',
          'It quietly falls back to the JS driver',
          'It works on iOS but not on Android',
        ],
        answer: 0,
        explain:
          'The native driver only animates props that need no layout pass, such as `transform` and `opacity`. Layout props like `width`, `height`, `margin` and `top` are rejected when the animation starts. Animate `transform: [{ scaleX }]` natively instead, or keep `width` on `useNativeDriver: false` and accept it shares the JS thread.',
      },
    ],
  },
  selfCheck: {
    points: [
      'I can predict a layout from the React Native flex defaults: column, stretch, no shrink.',
      'I can say where text styles inherit and why nested Text is laid out inline.',
      'I can tell JSI, TurboModules, Codegen, Fabric, bridgeless mode and Hermes apart.',
      'I can say what StyleSheet.create really does today and why people still use it.',
      'I can explain the default keyExtractor and when extraData is needed.',
      'I can explain windowSize, initialNumToRender and getItemLayout in a sentence each.',
      'I can say how Metro and Platform.select choose between ios, android, native and default.',
      'I can say what a long task blocks and what the native driver can and cannot animate.',
    ],
    followUps: [
      'How would you animate a card growing taller without leaving the UI thread?',
      'When would you reach for a synchronous native module call, and what does it cost?',
      'Why might a list with stable keys and extraData still re-render every row on a tap?',
      'How would you move a 400 ms computation off the JS thread?',
    ],
  },
};

export default drill;
