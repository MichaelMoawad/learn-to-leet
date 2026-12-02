// Interview lesson, code workspace (SPEC 10). Fitting a long document into a token budget:
// chunkText (paragraph, then sentence, then word seams), overlap, and selectChunks.
// Vendor neutral on purpose: only tokens, chunks and budgets. countTokens is a parameter, and the
// tests pass a word counter so results are exact. No em or en dashes anywhere in this file.
import type { ArrayStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

/** Paragraph sizes of the worked example, in tokens. P5 is the one that is too big for a chunk. */
const SIZES = [4, 5, 7, 3, 14];

/** The document as paragraphs, bar height = tokens. */
const paras = (tones: Partial<Record<number, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'paras',
  label: 'paragraphs',
  variant: 'bars',
  indices: false,
  cells: SIZES.map((value, i) => ({ id: 'p' + (i + 1), value, sub: 'P' + (i + 1), tone: tones[i] })),
});

/** The finished chunks, bar height = tokens used. */
const chunks = (cells: { id: string; value: number; tone?: Tone }[]): ArrayStructure => ({
  kind: 'array',
  id: 'chunks',
  label: 'chunks',
  variant: 'bars',
  indices: false,
  cells: cells.map((c, i) => ({ ...c, sub: 'ABCD'[i] })),
});

/** Chunks with a keyword score, for the selection steps. */
const scored = (tones: Partial<Record<number, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'score',
  label: 'keyword score',
  variant: 'bars',
  indices: false,
  cells: [1, 2, 3].map((value, i) => ({ id: 's' + i, value, sub: 'ABC'[i], tone: tones[i] })),
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'context-window',
  title: 'Fit a big document in context',
  module: 'ai-engineering',
  topic: 'Chunking and budgets',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'Why a model call has a token budget you must plan for',
    'How to cut text on natural seams instead of at a fixed length',
    'What overlap is for, and what it costs',
    'How to pick the best chunks for a question within a budget',
  ],

  problem: {
    statement: [
      'A support assistant answers questions from long help pages, but one model call can only read a limited number of tokens. You are given the text, a budget and a function `countTokens(text)` that says how many tokens a piece of text uses.',
      'Write `chunkText`, which takes `text`, `maxTokens` and `countTokens`. It returns an array of chunks, in order, and no chunk may use more than `maxTokens`. Paragraphs (separated by a blank line) are packed together while they fit. A paragraph that is too big on its own is split at sentence ends, and a sentence that is still too big is cut between words. No words may be lost.',
    ],
    examples: [
      {
        input: 'chunkText("One two.\\n\\nThree four five.\\n\\nSix.", 5, countWords)',
        output: '["One two.\\n\\nThree four five.", "Six."]',
        note: 'The first two paragraphs use 5 tokens together. Adding the third would use 6.',
      },
      {
        input: 'chunkText("Aaa bbb. Ccc ddd eee. Fff.", 4, countWords)',
        output: '["Aaa bbb.", "Ccc ddd eee. Fff."]',
        note: 'One paragraph, so it is cut at sentence ends and the short last sentence joins the one before.',
      },
    ],
    constraints: ['countTokens is passed in. Do not guess a token count yourself.', 'Chunks keep the original order and every word', 'Empty text gives an empty array'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'More text than fits',
      body: [
        'A model reads a limited number of tokens per call: its context window. Your instructions, the question and the answer all share it, so the text you can add is a budget.',
        'A long document will not fit in one go. You cut it into chunks, and each chunk has to stay within the budget.',
      ],
      leet: { pose: 'idle', says: 'Think of the budget as a suitcase. Pack in order and do not overfill.' },
      scene: {
        structures: [paras()],
        vars: [{ name: 'document', value: 33, tone: 'bad' }, { name: 'budget', value: 10 }],
        caption: 'Bar height is the tokens each uses',
      },
    },
    {
      kind: 'concept',
      title: 'Why not cut anywhere?',
      body: [
        'The simplest rule is to cut every N tokens. It always fits, but it slices straight through sentences, so a chunk can start in the middle of a thought.',
        'A model reading half a sentence, or a search that finds half a sentence, works with less meaning than the text had.',
      ],
      quiz: {
        question: 'What is the main problem with cutting every N tokens?',
        options: ['It splits sentences, so each piece loses meaning', 'Some chunks go over the budget', 'It changes the order of the text'],
        answer: 0,
        explain: 'Fixed cuts never exceed the budget and keep the order, but they land mid-sentence, so each chunk can start or end with a broken thought.',
      },
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'words',
            label: 'words',
            cells: [
              { id: 'w0', value: 'Fees' },
              { id: 'w1', value: 'rise' },
              { id: 'w2', value: 'if' },
              { id: 'w3', value: 'you', tone: 'bad' },
              { id: 'w4', value: 'pay', tone: 'bad' },
              { id: 'w5', value: 'late' },
              { id: 'w6', value: 'Ask' },
              { id: 'w7', value: 'us.' },
            ],
          },
        ],
        caption: 'A cut after four tokens splits a sentence',
      },
    },
    {
      kind: 'concept',
      title: 'Cut at natural seams',
      body: [
        'Cut where the text already breaks: first between paragraphs, then between sentences, and only as a last resort between words.',
        'Then pack greedily. Keep adding the next piece while the chunk still fits, and start a new chunk when it would not.',
      ],
      scene: {
        structures: [paras()],
        vars: [{ name: 'budget', value: 10 }],
        caption: 'Paragraphs first, sentences if needed',
      },
    },
    {
      kind: 'concept',
      title: 'Fill the first chunk',
      body: [
        'Budget 10. P1 uses 4, and P2 brings it to 9, which fits. P3 would make 16, so the chunk closes at 9.',
        'Check the size of the chunk with the next piece added, before you add it.',
      ],
      scene: {
        structures: [paras({ 0: 'good', 1: 'good', 2: 'bad' }), chunks([{ id: 'ca', value: 9, tone: 'good' }])],
        vars: [{ name: 'used', value: 9 }, { name: 'with P3', value: 16, tone: 'bad' }],
        caption: 'P3 does not fit, so chunk A closes',
      },
    },
    {
      kind: 'concept',
      title: 'Start the next chunk',
      body: [
        'P3 starts chunk B with 7. P4 adds 3 and the total is exactly 10, which still fits, because the limit is "no more than" the budget.',
        'P5 uses 14. It is bigger than the whole budget, so it cannot be packed as one piece.',
      ],
      scene: {
        structures: [
          paras({ 0: 'visited', 1: 'visited', 2: 'good', 3: 'good', 4: 'bad' }),
          chunks([{ id: 'ca', value: 9, tone: 'visited' }, { id: 'cb', value: 10, tone: 'good' }]),
        ],
        vars: [{ name: 'P5', value: 14, tone: 'bad' }, { name: 'budget', value: 10 }],
        caption: 'P5 alone is over the budget',
      },
    },
    {
      kind: 'concept',
      title: 'Split the big paragraph',
      body: [
        'Break P5 into its sentences, 6 and 8 tokens, and pack those the same way. 6 plus 8 is 14, too much, so each gets its own chunk.',
        'If one sentence alone were still too big, you would cut it between words.',
      ],
      scene: {
        structures: [
          paras({ 0: 'visited', 1: 'visited', 2: 'visited', 3: 'visited', 4: 'active' }),
          chunks([
            { id: 'ca', value: 9, tone: 'visited' },
            { id: 'cb', value: 10, tone: 'visited' },
            { id: 'cc', value: 6, tone: 'active' },
            { id: 'cd', value: 8, tone: 'active' },
          ]),
        ],
        caption: 'Four chunks, none over 10',
      },
    },
    {
      kind: 'concept',
      title: 'Overlap keeps context',
      body: [
        'A chunk that starts cold can lose what the end of the last one said. Overlap repeats the last few tokens of each chunk at the start of the next.',
        'It costs budget, so build the chunks with room to spare: the budget minus the overlap, then add the repeated tokens in front.',
      ],
      leet: { pose: 'hint', says: 'Overlap buys context and spends tokens. Keep it small.' },
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'first',
            label: 'chunk 1',
            cells: [{ id: 'a0', value: 'Pay' }, { id: 'a1', value: 'by', tone: 'good' }, { id: 'a2', value: 'June', tone: 'good' }],
          },
          {
            kind: 'array',
            id: 'second',
            label: 'chunk 2',
            cells: [
              { id: 'b0', value: 'by', tone: 'good' },
              { id: 'b1', value: 'June', tone: 'good' },
              { id: 'b2', value: 'or' },
              { id: 'b3', value: 'fees' },
              { id: 'b4', value: 'rise' },
            ],
          },
        ],
        flows: [{ from: 'first/a2', to: 'second/b1', tone: 'active' }],
        vars: [{ name: 'overlap', value: 2 }],
        caption: 'Two tokens repeat across the seam',
      },
    },
    {
      kind: 'concept',
      title: 'Pick chunks for a question',
      body: [
        'A question rarely needs every chunk. Score each chunk by how many distinct query words it contains, then take the best scores first while they fit the budget.',
        'Skip a chunk that does not fit and try the next. Never include a score of 0. Send the winners in document order, not score order.',
      ],
      quiz: {
        question: 'Budget 9. A has 6 tokens and score 1, B has 5 and score 2, C has 4 and score 3. What is sent?',
        options: ['B, C', 'C, B', 'A, B'],
        answer: 0,
        explain: 'C (score 3) fits with 4, then B (score 2) brings the total to 9. A no longer fits and is skipped. They go out in document order, B then C, not score order.',
      },
      scene: {
        structures: [
          scored(),
          { kind: 'array', id: 'size', label: 'tokens', variant: 'bars', indices: false, cells: [6, 5, 4].map((value, i) => ({ id: 'z' + i, value })) },
        ],
        vars: [{ name: 'budget', value: 9 }],
        caption: 'Best score first, while it fits',
      },
    },
    {
      kind: 'challenge',
      title: 'Chunk, overlap, select',
      body: ['Write `chunkText` first, then add the `overlap` argument and `selectChunks`. The word counter in the tests is what you get for `countTokens`.'],
      leet: { pose: 'hint', says: 'Measure the joined candidate, not the pieces. Separators count too.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['A context window is a budget. Spend it on whole, relevant pieces rather than arbitrary slices.'],
      takeaways: [
        'Cut on **seams**: paragraphs, then sentences, then words as a last resort.',
        'Pack **greedily** and test the candidate size before adding a piece.',
        'Overlap repeats context across a seam, and it spends budget.',
        'Select by score within the budget, then send chunks in **document order**.',
      ],
      complexity: { time: 'O(n log n) to rank n chunks', space: 'O(n) for the chunks' },
      scene: {
        structures: [
          scored({ 0: 'muted', 1: 'good', 2: 'good' }),
          { kind: 'array', id: 'size', label: 'tokens', variant: 'bars', indices: false, cells: [{ id: 'z0', value: 6, tone: 'muted' }, { id: 'z1', value: 5, tone: 'good' }, { id: 'z2', value: 4, tone: 'good' }] },
        ],
        vars: [{ name: 'sent', value: 'B, C', tone: 'good' }, { name: 'used', value: 9 }],
        caption: 'Best chunks, within 9, in order',
      },
    },
  ],

  workspace: {
    kind: 'code',
    clock: 'real',
    exports: ['chunkText', 'selectChunks'],
    starter: `// Split text into chunks of at most maxTokens, on paragraph then sentence seams.
// overlap: tokens repeated from the end of the previous chunk (part 2).
function chunkText(text: string, maxTokens: number, countTokens: (text: string) => number, overlap = 0): string[] {
  // Replace this line with your version.
  return [text];
}

// Pick the chunks that best match the query within the budget, in document order (part 3).
function selectChunks(chunks: string[], query: string, budget: number, countTokens: (text: string) => number): string[] {
  return chunks;
}
`,
    solution: `// Split text into chunks of at most maxTokens, on paragraph then sentence seams.
// overlap: tokens repeated from the end of the previous chunk (part 2).
function chunkText(text: string, maxTokens: number, countTokens: (text: string) => number, overlap = 0): string[] {
  // Leave room in each chunk for the overlap that will be added in front of it.
  const budget = Math.max(1, maxTokens - overlap);
  const units: { text: string; join: string }[] = [];

  // Last resort: a single sentence that is too big is cut between words.
  const addByWords = (sentence: string, join: string) => {
    let piece = '';
    for (const word of sentence.split(/\\s+/)) {
      const next = piece ? piece + ' ' + word : word;
      if (piece && countTokens(next) > budget) {
        units.push({ text: piece, join });
        join = ' ';
        piece = word;
      } else {
        piece = next;
      }
    }
    if (piece) units.push({ text: piece, join });
  };

  for (const raw of text.split(/\\n\\s*\\n/)) {
    const paragraph = raw.trim();
    if (!paragraph) continue;
    if (countTokens(paragraph) <= budget) {
      units.push({ text: paragraph, join: '\\n\\n' });
      continue;
    }
    // Too big for one chunk: use its sentences.
    let join = '\\n\\n';
    for (const sentence of paragraph.split(/(?<=[.!?])\\s+/)) {
      if (countTokens(sentence) <= budget) units.push({ text: sentence, join });
      else addByWords(sentence, join);
      join = ' ';
    }
  }

  // Pack greedily: add the next unit while the joined candidate still fits.
  const base: string[] = [];
  let current = '';
  for (const unit of units) {
    const candidate = current ? current + unit.join + unit.text : unit.text;
    if (current && countTokens(candidate) > budget) {
      base.push(current);
      current = unit.text;
    } else {
      current = candidate;
    }
  }
  if (current) base.push(current);

  if (overlap <= 0) return base;
  // Start each later chunk with the last words of the one before, up to overlap tokens.
  return base.map((chunk, i) => {
    if (i === 0) return chunk;
    const words = base[i - 1].split(/\\s+/);
    let tail = '';
    for (let k = words.length - 1; k >= 0; k--) {
      const next = words.slice(k).join(' ');
      if (countTokens(next) > overlap) break;
      tail = next;
    }
    return tail ? tail + ' ' + chunk : chunk;
  });
}

// Pick the chunks that best match the query within the budget, in document order (part 3).
function selectChunks(chunks: string[], query: string, budget: number, countTokens: (text: string) => number): string[] {
  const wordsOf = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) || [];
  const wanted = new Set(wordsOf(query));
  const ranked = chunks
    .map((text, index) => {
      const found = new Set(wordsOf(text));
      let score = 0;
      wanted.forEach((w) => {
        if (found.has(w)) score += 1;
      });
      return { text, index, score, size: countTokens(text) };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  let used = 0;
  const picked: typeof ranked = [];
  for (const c of ranked) {
    // A chunk that does not fit is skipped, a smaller one later may still fit.
    if (used + c.size <= budget) {
      picked.push(c);
      used += c.size;
    }
  }
  return picked.sort((a, b) => a.index - b.index).map((c) => c.text);
}
`,
    parts: [
      {
        title: 'Chunk on paragraph and sentence seams',
        brief: [
          '`chunkText` takes `text`, `maxTokens` and `countTokens` and returns chunks in order, each at most `maxTokens` by `countTokens`. Split on blank lines, pack paragraphs together with a blank line between them while they fit, split a paragraph that is too big at sentence ends, and cut a sentence that is still too big between words. Keep every word.',
        ],
        tests: [
          {
            name: 'chunks the example on paragraph then sentence seams',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const text = [
  'Refunds take five days.',
  'Email us to start one.',
  'Shipping is free on orders over fifty.',
  'Returns need receipts.',
  'Gift cards do not ever expire. Balances carry over to the next year too.',
].join('\\n\\n');
expect(chunkText(text, 10, count)).toEqual([
  'Refunds take five days.\\n\\nEmail us to start one.',
  'Shipping is free on orders over fifty.\\n\\nReturns need receipts.',
  'Gift cards do not ever expire.',
  'Balances carry over to the next year too.',
]);`,
          },
          {
            name: 'packs whole paragraphs up to the budget',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const text = ['One two.', 'Three four five.', 'Six.'].join('\\n\\n');
// 2 + 3 = 5 fits, adding the 1 more would make 6.
expect(chunkText(text, 5, count)).toEqual(['One two.\\n\\nThree four five.', 'Six.']);`,
          },
          {
            name: 'splits an oversized paragraph at sentence ends',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const text = 'Aaa bbb. Ccc ddd eee. Fff.';
expect(chunkText(text, 4, count)).toEqual(['Aaa bbb.', 'Ccc ddd eee. Fff.']);`,
          },
          {
            name: 'never goes over the budget',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const text = [
  'Refunds take five days.',
  'Email us to start one.',
  'Gift cards do not ever expire. Balances carry over to the next year too.',
].join('\\n\\n');
for (let max = 6; max <= 14; max++) {
  for (const chunk of chunkText(text, max, count)) {
    expect(count(chunk)).toBeLessThanOrEqual(max);
  }
}`,
          },
          {
            name: 'keeps every word in order',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const text = [
  'Refunds take five days.',
  'Gift cards do not ever expire. Balances carry over to the next year too.',
  'Returns need receipts.',
].join('\\n\\n');
const words = (t) => t.split(/\\s+/).filter(Boolean);
expect(words(chunkText(text, 7, count).join(' '))).toEqual(words(text));`,
          },
          {
            name: 'cuts a long sentence between words as a last resort',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const chunks = chunkText('one two three four five six seven', 3, count);
expect(chunks).toEqual(['one two three', 'four five six', 'seven']);`,
          },
          {
            name: 'gives no chunks for empty text',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
expect(chunkText('', 10, count)).toEqual([]);`,
          },
        ],
      },
      {
        title: 'Add overlap between chunks',
        brief: [
          'Add a fourth argument, `overlap` (default 0), in tokens. Each chunk after the first starts with the last words of the chunk before it, as many as fit in `overlap` tokens. Overlap counts toward the budget, so no chunk may exceed `maxTokens`: build the chunks with `maxTokens - overlap`, then add the repeated words in front.',
        ],
        tests: [
          {
            name: 'repeats the end of one chunk at the start of the next',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const chunks = chunkText('one two three four five six seven eight nine ten', 5, count, 2);
expect(chunks).toEqual([
  'one two three',
  'two three four five six',
  'five six seven eight nine',
  'eight nine ten',
]);`,
          },
          {
            name: 'counts the overlap inside the budget',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const text = 'one two three four five six seven eight nine ten eleven twelve';
for (const chunk of chunkText(text, 6, count, 2)) {
  // Adding the overlap on top of a full chunk would go over.
  expect(count(chunk)).toBeLessThanOrEqual(6);
}`,
          },
          {
            name: 'repeats exactly the last overlap words',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const words = (t) => t.split(/\\s+/).filter(Boolean);
const chunks = chunkText('one two three four five six seven eight nine ten', 6, count, 3);
for (let i = 1; i < chunks.length; i++) {
  expect(words(chunks[i]).slice(0, 3)).toEqual(words(chunks[i - 1]).slice(-3));
}`,
          },
          {
            name: 'loses nothing once the overlap is removed',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const words = (t) => t.split(/\\s+/).filter(Boolean);
const text = 'one two three four five six seven eight nine ten';
const chunks = chunkText(text, 5, count, 2);
const rebuilt = chunks.flatMap((chunk, i) => (i === 0 ? words(chunk) : words(chunk).slice(2)));
expect(rebuilt).toEqual(words(text));`,
          },
          {
            name: 'defaults to no overlap',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const text = ['One two.', 'Three four five.', 'Six.'].join('\\n\\n');
expect(chunkText(text, 5, count)).toEqual(['One two.\\n\\nThree four five.', 'Six.']);
expect(chunkText(text, 5, count, 0)).toEqual(['One two.\\n\\nThree four five.', 'Six.']);`,
          },
        ],
      },
      {
        title: 'Select chunks for a query',
        brief: [
          '`selectChunks` takes `chunks`, `query`, `budget` and `countTokens`. It scores each chunk by how many distinct query words it contains (whole words, ignoring case and punctuation). Take the highest scores first, earlier chunk on a tie, skip a chunk that does not fit and keep going, never take a score of 0. Return the winners in their original order.',
        ],
        tests: [
          {
            name: 'returns the winners in document order',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const chunks = [
  'The refund goes to your card.',
  'Shipping is free over fifty.',
  'Refund window is thirty days.',
];
// The last chunk scores highest, but it must still come last.
expect(selectChunks(chunks, 'refund days', 11, count)).toEqual([chunks[0], chunks[2]]);`,
          },
          {
            name: 'skips a chunk that does not fit and keeps looking',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const chunks = [
  'The refund window is thirty days for every order we ever ship.',
  'Cards get a refund.',
  'Money back in days.',
];
expect(selectChunks(chunks, 'refund days', 8, count)).toEqual([chunks[1], chunks[2]]);`,
          },
          {
            name: 'never sends a chunk with no match',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const chunks = ['Shipping is free.', 'Refund in five days.'];
// Plenty of budget left, but the first chunk is not relevant.
expect(selectChunks(chunks, 'refund', 100, count)).toEqual(['Refund in five days.']);`,
          },
          {
            name: 'matches whole words, ignoring case and punctuation',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const chunks = ['REFUND, please!', 'Refunded orders are final.', 'The category list.'];
expect(selectChunks(chunks, 'refund cat', 100, count)).toEqual(['REFUND, please!']);`,
          },
          {
            name: 'counts each query word once per chunk',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const chunks = ['Days and days and more days.', 'Refund within days.'];
// Counting repeats would rank the first chunk higher and fill the whole budget with it.
expect(selectChunks(chunks, 'refund days', 6, count)).toEqual(['Refund within days.']);`,
          },
          {
            name: 'gives ties to the earlier chunk',
            code: `const count = (t) => t.split(/\\s+/).filter(Boolean).length;
const chunks = ['Refund one.', 'Refund two.'];
expect(selectChunks(chunks, 'refund', 2, count)).toEqual(['Refund one.']);`,
          },
          {
            name: 'uses the countTokens it is given',
            code: `const letters = (t) => t.length;
expect(selectChunks(['refund'], 'refund', 5, letters)).toEqual([]);
expect(selectChunks(['refund'], 'refund', 6, letters)).toEqual(['refund']);`,
          },
        ],
      },
    ],
    hints: [
      'First turn the text into small pieces in order: paragraphs, and for a paragraph that is too big, its sentences. Then pack them: build a candidate string, and only keep it if `countTokens(candidate)` is within the budget.',
      'Join pieces from different paragraphs with a blank line, and pieces from one split paragraph with a space. For overlap, chunk with `maxTokens - overlap`, then put the last words of the previous chunk, up to `overlap` tokens, in front of each later chunk.',
      'For `selectChunks`, give each chunk a score from a Set of lowercase words, sort by score descending then by index, fill the budget with a loop that skips what does not fit, then sort the winners back by index.',
    ],
  },
};

export default lesson;
