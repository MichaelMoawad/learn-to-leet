// Code drill: pack a chat history into a token budget.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'context-packer',
  title: 'Pack a context window',
  module: 'ai-engineering',
  topic: 'Token budgets',
  difficulty: 'medium',
  minutes: 25,
  lesson: 'context-window',
  problem: {
    statement: [
      'A support assistant keeps a long conversation, but the model can only read a fixed number of tokens per request. Write `packContext`, which takes `messages`, `budget` and `countTokens` and chooses which messages to send.',
      'Each message is `{ role, content }`. If the first message has the role "system", it is always kept. After that, keep the newest messages that fit, and return them oldest first. `countTokens(text)` is passed in, so you never guess how a real tokenizer behaves.',
      'The system message counts against the budget too. Work backwards from the newest message and stop at the first one that does not fit, so the history never has holes in the middle.',
    ],
    examples: [
      {
        input: 'messages: system (2 tokens), user (3), assistant (2), user (3); budget 7',
        output: 'system, assistant, user (the oldest user message is dropped)',
      },
      {
        input: 'messages: system (1), small (1), big (5), recent (2); budget 4',
        output: 'system, recent',
        note: 'The small message would fit, but it sits behind one that did not.',
      },
    ],
    constraints: [
      'Return a new array and do not change the input.',
      'budget and every token count are whole numbers.',
      'If the first message is not a system message, there is nothing special to keep.',
    ],
  },
  workspace: {
    kind: 'code',
    exports: ['packContext'],
    starter: `type Message = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
};

// Keep the system message, then the newest messages that fit the budget, oldest first.
function packContext(
  messages: Message[],
  budget: number,
  countTokens: (text: string) => number,
  options: { summarize?: boolean } = {},
): Message[] {
  // Replace this line: it sends everything, which ignores the budget.
  return messages;
}
`,
    solution: `type Message = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
};

// Keep the system message, then the newest messages that fit the budget, oldest first.
function packContext(
  messages: Message[],
  budget: number,
  countTokens: (text: string) => number,
  options: { summarize?: boolean } = {},
): Message[] {
  const cost = (list: Message[]) => list.reduce((sum, m) => sum + countTokens(m.content), 0);
  if (cost(messages) <= budget) return messages.slice();

  const hasSystem = messages[0]?.role === 'system';
  const system = hasSystem ? [messages[0]] : [];
  const rest = hasSystem ? messages.slice(1) : messages.slice();
  const marker = (n: number): Message => ({
    role: 'system',
    content: '[' + n + ' earlier messages omitted]',
  });

  let used = cost(system);
  // Reserve room for the marker first, or adding it afterwards would break the budget.
  if (options.summarize) used += countTokens(marker(rest.length).content);

  const kept: Message[] = [];
  let end = rest.length;
  while (end > 0) {
    // A tool result and the call just before it are one unit: both stay or both go.
    const isResult = rest[end - 1].role === 'tool';
    const paired = isResult && end >= 2 && rest[end - 2].toolCallId === rest[end - 1].toolCallId;
    const start = paired ? end - 2 : end - 1;
    const unit = rest.slice(start, end);
    const unitCost = cost(unit);
    if (used + unitCost > budget) break;
    used += unitCost;
    kept.unshift(...unit);
    end = start;
  }

  // Everything before index "end" was dropped.
  const dropped = end;
  if (options.summarize && dropped > 0) return [...system, marker(dropped), ...kept];
  return [...system, ...kept];
}
`,
    parts: [
      {
        title: 'Newest messages that fit',
        brief: [
          'Keep a leading system message, then add messages from newest to oldest while they fit, and return everything oldest first. Count the system message against the budget. Stop at the first message that does not fit instead of skipping it. Return a new array.',
        ],
        tests: [
          {
            name: 'returns everything when it all fits',
            code: `const messages = [
  { role: 'system', content: 'be brief' },
  { role: 'user', content: 'hello there' },
  { role: 'assistant', content: 'hi' },
];
const count = (text) => text.split(' ').length;
expect(packContext(messages, 5, count)).toEqual(messages);`,
          },
          {
            name: 'keeps the system message and the newest messages that fit',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'be brief' };
const oldUser = { role: 'user', content: 'one two three' };
const reply = { role: 'assistant', content: 'four five' };
const newUser = { role: 'user', content: 'six seven eight' };
// 2 + 2 + 3 = 7, an exact fit, so the oldest user message is the one to go.
expect(packContext([system, oldUser, reply, newUser], 7, count)).toEqual([system, reply, newUser]);`,
          },
          {
            name: 'stops at the first message that does not fit',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'rules' };
const small = { role: 'user', content: 'tiny' };
const big = { role: 'assistant', content: 'a b c d e' };
const recent = { role: 'user', content: 'new one' };
// The small message would fit, but keeping it would leave a hole behind the big one.
expect(packContext([system, small, big, recent], 4, count)).toEqual([system, recent]);`,
          },
          {
            name: 'counts the system message against the budget',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'one two three' };
const user = { role: 'user', content: 'hello there' };
expect(packContext([system, user], 4, count)).toEqual([system]);`,
          },
          {
            name: 'works without a system message',
            code: `const count = (text) => text.split(' ').length;
const first = { role: 'user', content: 'a b' };
const second = { role: 'assistant', content: 'c d' };
const third = { role: 'user', content: 'e f' };
expect(packContext([first, second, third], 4, count)).toEqual([second, third]);`,
          },
          {
            name: 'returns a new array and leaves the input alone',
            code: `const count = (text) => text.split(' ').length;
const messages = [
  { role: 'system', content: 'rules' },
  { role: 'user', content: 'one two three' },
  { role: 'user', content: 'four' },
];
const before = messages.slice();
const result = packContext(messages, 2, count);
expect(result).not.toBe(messages);
expect(messages).toEqual(before);`,
          },
        ],
      },
      {
        title: 'Never split a tool call',
        brief: [
          'The assistant can ask for a tool: a message with a `toolCallId`, followed directly by a `tool` message carrying the same id. A result without its call confuses the model, so the two travel together. Keep both or drop both, and count them as one unit when walking back.',
        ],
        tests: [
          {
            name: 'drops a tool call together with its result',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'rules' };
const call = { role: 'assistant', content: 'look up order', toolCallId: 'c1' };
const result = { role: 'tool', content: 'order shipped monday', toolCallId: 'c1' };
const user = { role: 'user', content: 'ok thanks' };
// The result alone would fit, but its call would not. Neither may stay.
expect(packContext([system, call, result, user], 7, count)).toEqual([system, user]);`,
          },
          {
            name: 'keeps a call and its result when both fit',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'rules' };
const older = { role: 'user', content: 'hi there please' };
const call = { role: 'assistant', content: 'look up order', toolCallId: 'c1' };
const result = { role: 'tool', content: 'order shipped monday', toolCallId: 'c1' };
const user = { role: 'user', content: 'ok thanks' };
expect(packContext([system, older, call, result, user], 9, count)).toEqual([system, call, result, user]);`,
          },
          {
            name: 'drops the older pair whole and keeps the newer pair',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'rules' };
const call1 = { role: 'assistant', content: 'look up order', toolCallId: 'c1' };
const result1 = { role: 'tool', content: 'order shipped monday', toolCallId: 'c1' };
const call2 = { role: 'assistant', content: 'check refund', toolCallId: 'c2' };
const result2 = { role: 'tool', content: 'refund paid', toolCallId: 'c2' };
// Budget 8 has room for the first result alone, which would be an orphan.
expect(packContext([system, call1, result1, call2, result2], 8, count)).toEqual([system, call2, result2]);`,
          },
          {
            name: 'keeps a pair that exactly fills the budget',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'rules' };
const note = { role: 'user', content: 'older note here' };
const call = { role: 'assistant', content: 'look up order', toolCallId: 'c1' };
const result = { role: 'tool', content: 'order shipped monday', toolCallId: 'c1' };
expect(packContext([system, note, call, result], 7, count)).toEqual([system, call, result]);`,
          },
        ],
      },
      {
        title: 'Summary marker for dropped history',
        brief: [
          'Add a fourth argument, `{ summarize: true }`. When it is set and anything was dropped, insert one message right after the system message, with `role: "system"` and the content "[N earlier messages omitted]", where N is the number of dropped messages. The marker counts against the budget, so the packed total must still fit.',
        ],
        tests: [
          {
            name: 'adds a marker after the system message',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'rules' };
const firstQuestion = { role: 'user', content: 'first question here' };
const firstAnswer = { role: 'assistant', content: 'first answer here' };
const secondQuestion = { role: 'user', content: 'second question' };
const secondAnswer = { role: 'assistant', content: 'second answer' };
const packed = packContext([system, firstQuestion, firstAnswer, secondQuestion, secondAnswer], 9, count, { summarize: true });
expect(packed).toEqual([
  system,
  { role: 'system', content: '[2 earlier messages omitted]' },
  secondQuestion,
  secondAnswer,
]);`,
          },
          {
            name: 'counts the marker against the budget',
            code: `const count = (text) => text.split(' ').length;
const messages = [
  { role: 'system', content: 'rules' },
  { role: 'user', content: 'first question here' },
  { role: 'assistant', content: 'first answer here' },
  { role: 'user', content: 'second question' },
  { role: 'assistant', content: 'second answer' },
];
const packed = packContext(messages, 9, count, { summarize: true });
const used = packed.reduce((sum, m) => sum + count(m.content), 0);
expect(used).toBeLessThanOrEqual(9);`,
          },
          {
            name: 'adds no marker when everything fits',
            code: `const count = (text) => text.split(' ').length;
const messages = [
  { role: 'system', content: 'rules' },
  { role: 'user', content: 'first question here' },
  { role: 'assistant', content: 'first answer here' },
];
expect(packContext(messages, 7, count, { summarize: true })).toEqual(messages);`,
          },
          {
            name: 'adds no marker unless asked',
            code: `const count = (text) => text.split(' ').length;
const messages = [
  { role: 'system', content: 'rules' },
  { role: 'user', content: 'first question here' },
  { role: 'assistant', content: 'first answer here' },
  { role: 'user', content: 'second question' },
];
const packed = packContext(messages, 6, count);
expect(packed.some((m) => m.content.includes('omitted'))).toBeFalsy();`,
          },
          {
            name: 'counts both halves of a dropped tool pair',
            code: `const count = (text) => text.split(' ').length;
const system = { role: 'system', content: 'rules' };
const call = { role: 'assistant', content: 'look up order', toolCallId: 'c1' };
const result = { role: 'tool', content: 'order shipped monday', toolCallId: 'c1' };
const user = { role: 'user', content: 'ok thanks' };
const packed = packContext([system, call, result, user], 7, count, { summarize: true });
expect(packed).toEqual([system, { role: 'system', content: '[2 earlier messages omitted]' }, user]);`,
          },
        ],
      },
    ],
    hints: [
      'Walk the messages from newest to oldest, keeping a running total that starts with the system message. Stop at the first message that would push the total over the budget, then put the kept ones back in order.',
      'Treat a tool result and the call before it as one unit with one combined cost. Check the unit against the budget, not each half.',
      'For the marker, add its cost to the running total before you start walking. The number of dropped messages is the index where the walk stopped.',
    ],
  },
};

export default drill;
