// Interview drill, design workspace (SPEC 10). Frontend design of a colour picker component.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'color-picker',
  title: 'Design a colour picker',
  module: 'design',
  topic: 'Colour picker component',
  difficulty: 'medium',
  minutes: 40,
  lesson: 'design-round-framework',
  problem: {
    statement: [
      'Design a colour picker component that other teams will drop into their apps, such as a design tool, a chart editor and a theme settings page. It shows a saturation and brightness square, a hue slider, an optional opacity slider, a text field for the value, and a row of saved swatches.',
      'Walk through the component API, how it holds colour internally, how the drag stays smooth, how it works with a keyboard and a screen reader, and how a team could theme it or use it inside a form.',
    ],
    examples: [],
    constraints: [
      'Dragging must stay at 60 frames per second on a mid-range phone',
      'Must be fully usable without a mouse',
      'Used in forms, so it needs to work controlled and uncontrolled',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Requirements and scope', prompt: 'Which formats and features are in, who uses it, and what is out of scope.' },
      { title: 'Component API', prompt: 'Props, events and how it works controlled and uncontrolled.' },
      { title: 'Colour model and state', prompt: 'What the internal state is, and how you convert between formats.' },
      { title: 'Drag and performance', prompt: 'Pointer handling, rendering during a drag, and what you avoid doing per frame.' },
      { title: 'Accessibility', prompt: 'Keyboard, roles, labels, announcements and contrast.' },
      { title: 'Edge cases and trade-offs', prompt: 'Invalid input, wide gamut, theming, testing, what you left out.' },
    ],
    rubric: [
      {
        title: 'Scope',
        points: [
          'Asked which output formats (hex, rgb, hsl) and whether opacity and an eyedropper are needed',
          'Said what is out of scope, for example colour spaces beyond sRGB',
        ],
      },
      {
        title: 'API',
        points: [
          'Supports both value and onChange (controlled) and defaultValue (uncontrolled)',
          'Separates a live onChange during drag from an onChangeEnd or commit event on release',
          'Value is a plain string or object, with format a prop, so forms and serialisation stay simple',
        ],
      },
      {
        title: 'Colour model',
        points: [
          'Holds state as HSV (or HSL) plus alpha, because the square and slider are hue, saturation and brightness',
          'Keeps hue in state so dragging brightness to zero does not lose the hue when converting through hex',
          'Parses text input leniently, ignores invalid values, and reverts on blur',
        ],
      },
      {
        title: 'Performance',
        points: [
          'Pointer events with pointer capture so the drag continues outside the element',
          'Updates throttled to one per animation frame, with the thumb moved by transform',
          'The gradient background changes only when hue changes, not on every move',
        ],
      },
      {
        title: 'Accessibility and judgement',
        points: [
          'Thumb is a focusable slider with arrow keys, shift for larger steps, aria-valuetext in plain colour terms',
          'Text field gives an accessible alternative to the 2D square, and swatches are buttons with names',
          'Does not rely on colour alone: shows the value as text and checks contrast for its own UI',
        ],
      },
    ],
    modelAnswer: [
      '**Scope.** I would confirm hex, rgb and hsl text input, an opacity slider, and saved swatches. An eyedropper depends on browser support, so it is optional. Wide gamut colour spaces are out of scope for the first version. The component must work in forms.',
      '**API.** `value` and `onChange` for controlled use, `defaultValue` for uncontrolled. `onChange` fires continuously during a drag so a preview can follow; `onChangeEnd` fires on release, which is what an app should save or send to a server. `format` chooses the output string, and `showAlpha`, `swatches` and `disabled` are simple props. A hidden input with the current value lets it submit with a plain form.',
      '**Colour model.** Internally I keep `{ h, s, v, a }`. The square edits s and v, the slider edits h, and converting to hex only happens for display and output. This matters: if state was hex, dragging brightness to zero gives black, and the hue is lost, so the square would jump when you drag back. Text input is parsed leniently (with or without a hash, three or six digits); a bad value does not change state and reverts on blur.',
      '**Drag and performance.** Pointer events with `setPointerCapture` so the drag keeps working outside the square, and `touch-action: none` on the surface. Each move records the latest position, and one `requestAnimationFrame` per frame applies it. The thumb moves with a transform. The square\'s gradient only depends on hue, so it is repainted only when hue changes. The parent is not re-rendered per move unless it asked for `onChange`, and I would memoise the swatches.',
      '**Accessibility.** The square is exposed as two sliders or one thumb with arrow keys: left and right change saturation, up and down change brightness, shift moves ten times as far, and `aria-valuetext` says something like "saturation 60 percent, brightness 40 percent". The hue slider is a native range input styled, or a role slider. The text field is the always-available accessible route. Swatches are buttons with names. I would not rely on colour alone, so I show the value as text.',
      '**Trade-offs.** Controlled and uncontrolled both cost extra code but teams expect them. Throttling to a frame loses nothing visible. I would test the colour maths with unit tests (round trips and edge values like pure black), and the interaction with component tests for the keyboard.',
    ],
    followUps: [
      'The parent updates a chart on every onChange and it gets janky. What do you do?',
      'How would you support colours outside sRGB, such as display P3?',
      'How would you let a team restyle the picker without forking it?',
      'How do you test the drag behaviour reliably?',
      'How would you show whether a colour passes contrast against a background?',
    ],
  },
};

export default drill;
