// Code drill: an incremental server-sent events parser.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'stream-parser',
  title: 'Parse a streamed response',
  module: 'ai-engineering',
  topic: 'Server-sent events',
  difficulty: 'medium',
  minutes: 25,
  problem: {
    statement: [
      'A model streams its answer as server-sent events: text lines, with a blank line ending each event. The network hands you arbitrary chunks of that text, and a chunk can end in the middle of a line, or even in the middle of a word.',
      'Write `createParser(onEvent)`. It returns an object with a `feed(chunk)` method. Whenever a full event has arrived, call `onEvent({ event: "message", data })`, where `data` is the text after `data:` with one leading space removed.',
      'An event is only complete when its blank line arrives. Anything incomplete must wait in a buffer for the next chunk.',
    ],
    examples: [
      {
        input: 'feed("data: hel"), then feed("lo\\n\\n")',
        output: 'onEvent({ event: "message", data: "hello" }) once, after the second chunk',
      },
      {
        input: 'feed("data: a\\n\\ndata: b\\n\\n")',
        output: 'two events, a then b',
      },
    ],
    constraints: ['Lines end with a newline character.', 'Chunks can be any size, including one character.'],
  },
  workspace: {
    kind: 'code',
    exports: ['createParser'],
    starter: `type StreamEvent = { event: string; data: string };

// Buffer incoming text and call onEvent for every completed event.
function createParser(onEvent: (event: StreamEvent) => void) {
  return {
    // Add a chunk of text. Emit any events that are now complete.
    feed(chunk: string): void {
      // Replace this: nothing is parsed yet.
    },
    // True once the stream has ended (part 3).
    done: false,
  };
}
`,
    solution: `type StreamEvent = { event: string; data: string };

// Buffer incoming text and call onEvent for every completed event.
function createParser(onEvent: (event: StreamEvent) => void) {
  let buffer = '';
  let eventName = '';
  let dataLines: string[] = [];
  let finished = false;

  // A blank line ends the event being built.
  const dispatch = () => {
    // Comments and unknown fields leave no data, so there is nothing to send.
    if (dataLines.length === 0) {
      eventName = '';
      return;
    }
    const data = dataLines.join('\\n');
    const event = eventName || 'message';
    dataLines = [];
    eventName = '';
    if (data === '[DONE]') {
      finished = true;
      return;
    }
    onEvent({ event, data });
  };

  const handleLine = (raw: string) => {
    const line = raw.endsWith('\\r') ? raw.slice(0, -1) : raw;
    if (line === '') return dispatch();
    if (line.startsWith(':')) return; // comment, often a keep-alive
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1); // only one space is ever stripped
    if (field === 'data') dataLines.push(value);
    else if (field === 'event') eventName = value;
  };

  return {
    feed(chunk: string): void {
      if (finished) return;
      buffer += chunk;
      let newline = buffer.indexOf('\\n');
      // Only whole lines are handled. The tail after the last newline waits for more text.
      while (newline !== -1 && !finished) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        handleLine(line);
        newline = buffer.indexOf('\\n');
      }
    },
    get done() {
      return finished;
    },
  };
}
`,
    parts: [
      {
        title: 'Lines split across chunks',
        brief: [
          'Collect `data:` lines and emit `{ event: "message", data }` when the blank line arrives. Chunks may cut a line anywhere, even between the two newlines that end an event, so keep unfinished text in a buffer and handle only whole lines.',
        ],
        tests: [
          {
            name: 'emits an event once the blank line arrives',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: hello\\n\\n');
expect(onEvent.callCount).toBe(1);
expect(onEvent.calls[0][0]).toEqual({ event: 'message', data: 'hello' });`,
          },
          {
            name: 'waits for the blank line before emitting',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: hello\\n');
expect(onEvent.callCount).toBe(0);
parser.feed('\\n');
expect(onEvent.callCount).toBe(1);`,
          },
          {
            name: 'joins a line that is split across chunks',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('da');
parser.feed('ta: hel');
parser.feed('lo\\n');
parser.feed('\\n');
expect(onEvent.callCount).toBe(1);
expect(onEvent.calls[0][0].data).toBe('hello');`,
          },
          {
            name: 'emits two events from one chunk in order',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: first\\n\\ndata: second\\n\\n');
expect(onEvent.calls.map((call) => call[0].data)).toEqual(['first', 'second']);`,
          },
          {
            name: 'handles a chunk that cuts between the two newlines',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: a\\n');
parser.feed('\\ndata: b\\n\\n');
expect(onEvent.calls.map((call) => call[0].data)).toEqual(['a', 'b']);`,
          },
          {
            name: 'copes with one character at a time',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
for (const char of 'data: slow and steady\\n\\n') parser.feed(char);
expect(onEvent.callCount).toBe(1);
expect(onEvent.calls[0][0].data).toBe('slow and steady');`,
          },
        ],
      },
      {
        title: 'Fields, comments and line endings',
        brief: [
          'Real streams use more of the format. Several `data:` lines in one event join with a newline. An `event:` line names the event, and the name resets after each dispatch. Lines starting with a colon are comments. A blank line with no data emits nothing. Strip only one space after the colon, and accept `\\r\\n` line endings.',
        ],
        tests: [
          {
            name: 'joins several data lines with a newline',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: line one\\ndata: line two\\n\\n');
expect(onEvent.callCount).toBe(1);
expect(onEvent.calls[0][0].data).toBe('line one\\nline two');`,
          },
          {
            name: 'uses the event name when there is one',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('event: update\\ndata: {"n":1}\\n\\n');
expect(onEvent.calls[0][0]).toEqual({ event: 'update', data: '{"n":1}' });`,
          },
          {
            name: 'does not carry an event name into the next event',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('event: update\\ndata: one\\n\\ndata: two\\n\\n');
expect(onEvent.calls[0][0].event).toBe('update');
expect(onEvent.calls[1][0].event).toBe('message');`,
          },
          {
            name: 'ignores comment lines and empty events',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed(': keep-alive\\n\\n');
parser.feed(': another\\ndata: hi\\n\\n');
expect(onEvent.callCount).toBe(1);
expect(onEvent.calls[0][0].data).toBe('hi');`,
          },
          {
            name: 'strips only one leading space from the value',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data:  two spaces\\n\\n');
parser.feed('data:tight\\n\\n');
expect(onEvent.calls[0][0].data).toBe(' two spaces');
expect(onEvent.calls[1][0].data).toBe('tight');`,
          },
          {
            name: 'accepts carriage return and line feed endings',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('event: ping\\r\\ndata: ok\\r\\n\\r\\n');
expect(onEvent.calls[0][0]).toEqual({ event: 'ping', data: 'ok' });`,
          },
          {
            name: 'joins multi-line data that arrives in pieces',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: a\\nda');
parser.feed('ta: b\\n');
expect(onEvent.callCount).toBe(0);
parser.feed('\\n');
expect(onEvent.calls[0][0].data).toBe('a\\nb');`,
          },
        ],
      },
      {
        title: 'The DONE sentinel ends the stream',
        brief: [
          'Many streams finish with an event whose data is exactly `[DONE]`. That event is not passed to `onEvent`. It ends the stream: later chunks are ignored, including events in the same chunk, and `parser.done` becomes true. Data that merely starts with `[DONE]` is a normal event.',
        ],
        tests: [
          {
            name: 'does not emit the DONE event itself',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: a\\n\\ndata: [DONE]\\n\\n');
expect(onEvent.callCount).toBe(1);
expect(onEvent.calls[0][0].data).toBe('a');`,
          },
          {
            name: 'ignores chunks fed after DONE',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: [DONE]\\n\\n');
parser.feed('data: late\\n\\n');
expect(onEvent.callCount).toBe(0);`,
          },
          {
            name: 'ignores events after DONE in the same chunk',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: [DONE]\\n\\ndata: late\\n\\n');
expect(onEvent.callCount).toBe(0);`,
          },
          {
            name: 'reports done only after the sentinel arrives',
            code: `const parser = createParser(spy());
expect(parser.done).toBe(false);
parser.feed('data: a\\n\\n');
expect(parser.done).toBe(false);
parser.feed('data: [DONE]\\n\\n');
expect(parser.done).toBe(true);`,
          },
          {
            name: 'finds DONE even when it is split across chunks',
            code: `const parser = createParser(spy());
parser.feed('data: [DO');
parser.feed('NE]\\n');
expect(parser.done).toBe(false);
parser.feed('\\n');
expect(parser.done).toBe(true);`,
          },
          {
            name: 'treats data that only starts with DONE as normal',
            code: `const onEvent = spy();
const parser = createParser(onEvent);
parser.feed('data: [DONE] soon\\n\\n');
expect(onEvent.callCount).toBe(1);
expect(parser.done).toBe(false);`,
          },
        ],
      },
    ],
    hints: [
      'Keep a string buffer. On each feed, append the chunk, then repeatedly cut off everything up to the first newline and handle that line. Whatever is left after the last newline stays in the buffer.',
      'Keep the event being built (a name and a list of data lines) outside the loop. A blank line sends it and clears it. Skip lines that start with a colon, and remove at most one space after the field colon.',
      'For the sentinel, check the joined data when you dispatch. Set a finished flag and have feed return early, and stop the line loop too, once it is set.',
    ],
  },
};

export default drill;
