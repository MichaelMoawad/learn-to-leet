// Drill: event emitter (async JavaScript, code workspace). Our own scenario.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'event-emitter',
  title: 'Event emitter',
  module: 'async-javascript',
  topic: 'Event emitters',
  difficulty: 'easy',
  minutes: 20,
  problem: {
    statement: [
      'Build a small event emitter, the kind that sits behind a chat widget or a game loop. Write a class `EventEmitter` with three methods.',
      '`on(event, listener)` registers a function for an event name. `off(event, listener)` removes that function again. `emit(event, ...args)` calls every listener registered for that event, in the order they were added, passing the arguments through.',
      'Events are independent: emitting "message" never calls a listener registered for "typing". Emitting an event nobody listens to does nothing and does not throw.',
    ],
    examples: [
      {
        input: 'emitter.on("greet", log); emitter.emit("greet", "Ada", 36)',
        output: 'log is called once with "Ada" and 36',
      },
      {
        input: 'emitter.on("greet", log); emitter.off("greet", log); emitter.emit("greet")',
        output: 'log is not called',
      },
    ],
    constraints: ['Listeners are plain functions.', 'Listeners run synchronously inside emit.'],
  },
  workspace: {
    kind: 'code',
    exports: ['EventEmitter'],
    clock: 'real',
    starter: `type Listener = (...args: any[]) => void;

class EventEmitter {
  // Register a listener for an event name.
  on(event: string, listener: Listener): void {
    // Replace this with your version.
  }

  // Remove a listener that was registered for that event.
  off(event: string, listener: Listener): void {}

  // Call each listener for the event, in order, with the given arguments.
  emit(event: string, ...args: any[]): void {}
}
`,
    solution: `type Listener = (...args: any[]) => void;

class EventEmitter {
  private listeners = new Map<string, Listener[]>();

  on(event: string, listener: Listener): void {
    const list = this.listeners.get(event) ?? [];
    list.push(listener);
    this.listeners.set(event, list);
  }

  once(event: string, listener: Listener): void {
    const wrapper: Listener & { original?: Listener } = (...args) => {
      this.off(event, wrapper);
      listener(...args);
    };
    // Remember the original so off(event, listener) can find the wrapper.
    wrapper.original = listener;
    this.on(event, wrapper);
  }

  off(event: string, listener: Listener): void {
    const list = this.listeners.get(event);
    if (!list) return;
    const index = list.findIndex((l) => l === listener || (l as any).original === listener);
    if (index !== -1) list.splice(index, 1);
  }

  emit(event: string, ...args: any[]): boolean {
    // Loop over a copy: a listener that removes itself must not shift the one after it.
    const list = [...(this.listeners.get(event) ?? [])];
    for (const listener of list) listener(...args);
    return list.length > 0;
  }
}
`,
    parts: [
      {
        title: 'on, off and emit',
        brief: [
          'Implement `on`, `off` and `emit`. Listeners for an event run in registration order and receive the emit arguments. Different events do not interfere. `off` removes only the listener it is given and ignores unknown events or listeners. Emitting an event with no listeners must not throw.',
        ],
        tests: [
          {
            name: 'a listener receives the emitted arguments',
            code: `const emitter = new EventEmitter();
const listener = spy();
emitter.on('greet', listener);
emitter.emit('greet', 'Ada', 36);
expect(listener.callCount).toBe(1);
expect(listener.calls[0]).toEqual(['Ada', 36]);`,
          },
          {
            name: 'listeners run in registration order',
            code: `const emitter = new EventEmitter();
const order = [];
emitter.on('tick', () => order.push('first'));
emitter.on('tick', () => order.push('second'));
emitter.on('tick', () => order.push('third'));
emitter.emit('tick');
expect(order).toEqual(['first', 'second', 'third']);`,
          },
          {
            name: 'events are independent',
            code: `const emitter = new EventEmitter();
const onMessage = spy();
const onTyping = spy();
emitter.on('message', onMessage);
emitter.on('typing', onTyping);
emitter.emit('message', 'hi');
expect(onMessage.callCount).toBe(1);
expect(onTyping.callCount).toBe(0);`,
          },
          {
            name: 'off removes only the given listener',
            code: `const emitter = new EventEmitter();
const keep = spy();
const drop = spy();
emitter.on('tick', keep);
emitter.on('tick', drop);
emitter.off('tick', drop);
emitter.emit('tick');
expect(keep.callCount).toBe(1);
expect(drop.callCount).toBe(0);`,
          },
          {
            name: 'off for an unknown event or listener does nothing',
            code: `const emitter = new EventEmitter();
const listener = spy();
emitter.on('tick', listener);
emitter.off('nothing', listener);
emitter.off('tick', () => {});
emitter.emit('tick');
expect(listener.callCount).toBe(1);`,
          },
          {
            name: 'emitting an event nobody listens to does not throw',
            code: `const emitter = new EventEmitter();
expect(() => emitter.emit('silence', 1, 2)).not.toThrow();`,
          },
        ],
      },
      {
        title: 'Add once',
        brief: [
          'Add `once(event, listener)`. The listener runs on the next emit of that event only, then removes itself, and it still receives the arguments. Calling `off(event, listener)` with the original function before the event fires must cancel it.',
        ],
        tests: [
          {
            name: 'a once listener runs only the first time',
            code: `const emitter = new EventEmitter();
const listener = spy();
emitter.once('ready', listener);
emitter.emit('ready');
emitter.emit('ready');
expect(listener.callCount).toBe(1);`,
          },
          {
            name: 'a once listener receives the arguments',
            code: `const emitter = new EventEmitter();
const listener = spy();
emitter.once('ready', listener);
emitter.emit('ready', 'a', 'b');
expect(listener.calls[0]).toEqual(['a', 'b']);`,
          },
          {
            name: 'off with the original function cancels a once listener',
            code: `// once wraps the listener, so off has to recognise the function the caller passed in.
const emitter = new EventEmitter();
const listener = spy();
emitter.once('ready', listener);
emitter.off('ready', listener);
emitter.emit('ready');
expect(listener.callCount).toBe(0);`,
          },
          {
            name: 'once and on listeners keep their order',
            code: `const emitter = new EventEmitter();
const order = [];
emitter.on('go', () => order.push('on 1'));
emitter.once('go', () => order.push('once'));
emitter.on('go', () => order.push('on 2'));
emitter.emit('go');
emitter.emit('go');
expect(order).toEqual(['on 1', 'once', 'on 2', 'on 1', 'on 2']);`,
          },
        ],
      },
      {
        title: 'Safe emit and return value',
        brief: [
          'Make `emit` safe when listeners change the list while it runs. A listener that removes itself must not make the next listener get skipped, and a listener added during an emit waits for the next emit. `emit` also returns true if at least one listener was called, and false if there were none.',
        ],
        tests: [
          {
            name: 'a listener removing itself does not skip the next one',
            code: `// Removing from the array you are looping over shifts the next listener into the slot you just passed.
const emitter = new EventEmitter();
const second = spy();
const third = spy();
const first = () => emitter.off('tick', first);
emitter.on('tick', first);
emitter.on('tick', second);
emitter.on('tick', third);
emitter.emit('tick');
expect(second.callCount).toBe(1);
expect(third.callCount).toBe(1);`,
          },
          {
            name: 'a once listener does not make its neighbour skip',
            code: `const emitter = new EventEmitter();
const after = spy();
emitter.once('tick', () => {});
emitter.on('tick', after);
emitter.emit('tick');
expect(after.callCount).toBe(1);`,
          },
          {
            name: 'a listener added during emit waits for the next emit',
            code: `const emitter = new EventEmitter();
const late = spy();
emitter.on('tick', () => emitter.on('tick', late));
emitter.emit('tick');
expect(late.callCount).toBe(0);
emitter.emit('tick');
expect(late.callCount).toBe(1);`,
          },
          {
            name: 'emit returns true when someone listened',
            code: `const emitter = new EventEmitter();
emitter.on('tick', () => {});
expect(emitter.emit('tick')).toBe(true);`,
          },
          {
            name: 'emit returns false when nobody listened',
            code: `const emitter = new EventEmitter();
expect(emitter.emit('tick')).toBe(false);
const listener = () => {};
emitter.on('tick', listener);
emitter.off('tick', listener);
expect(emitter.emit('tick')).toBe(false);`,
          },
          {
            name: 'a once listener counts as a listener only the first time',
            code: `const emitter = new EventEmitter();
emitter.once('ready', () => {});
expect(emitter.emit('ready')).toBe(true);
expect(emitter.emit('ready')).toBe(false);`,
          },
        ],
      },
    ],
    hints: [
      'Keep a Map from event name to an array of listeners. `on` pushes onto the array, `off` splices the matching function out, and `emit` loops over the array calling each one with `...args`.',
      'For `once`, register a wrapper that calls `off` on itself and then calls your listener. Store the original function on the wrapper, so `off(event, original)` can match either the function itself or the wrapper behind it.',
      'In `emit`, copy the array before looping (`[...list]`), so removals and additions during the loop cannot change which listeners run. Return whether the copy had any listeners.',
    ],
  },
};

export default drill;
