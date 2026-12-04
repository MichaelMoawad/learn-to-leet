// npm run check-content [slug]  (SPEC 4.6)
// The definition of done for every lesson, practice problem and interview lesson or drill: schema
// and size rules, copy rules, references, and both reference solutions passing while both starters
// compile and fail. Python runs through the `pyodide` npm package, JS / TS through Sucrase, both
// through the same harness as the browser. Files are loaded from disk because import.meta.glob only
// exists inside Vite. The slug argument may name any kind of file. The rules that need no code run
// live in content-rules.ts, shared with the unit tests. Interview code, testing and UI workspaces
// are run by their own checkers (SPEC 10.2), imported on demand. Quiz questions with `verify: 'logs'`
// (lesson steps and quiz workspaces) run their code through scripts/verify-logs.ts.
// Scene bounds: every lesson's composed scenes (Leet included) must fit 480 by 480 px at scale 1
// (SPEC 3.1 rule 4), measured with the engine's own visual/compose.ts.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import type { Challenge, Json, Language, Lesson, PracticeProblem, Step, ValueType } from '../src/content/schema.ts';
import type { CodeWorkspace, InterviewItem, TestingWorkspace, UiWorkspace } from '../src/content/interview-schema.ts';
import { allLessonSlugs } from '../src/content/modules.ts';
import { manifest, type PracticeEntry } from '../src/content/practice/manifest.ts';
import { buildRequest, type FromWorker, type TestEndMessage } from '../src/sandbox/protocol.ts';
import { compareValues, jsonEqual, judge, validators } from '../src/sandbox/compare.ts';
import { runJs } from '../src/sandbox/harness/js.ts';
import { runPython, type PyRuntime } from '../src/sandbox/harness/python.ts';
import { interviewModules } from '../src/content/interview/modules.ts';
import { checkLogs } from './verify-logs.ts';
import { checkInterviewItem, checkInterviewManifest, checkLessonSteps, checkMarkdown, eachString, EM_DASH, EN_DASH, IDENT, totalWords, words } from './content-rules.ts';

const contentDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/content');
const lessonsDir = path.join(contentDir, 'lessons');
const practiceDir = path.join(contentDir, 'practice');
const interviewLessonsDir = path.join(contentDir, 'interview', 'lessons');
const interviewDrillsDir = path.join(contentDir, 'interview', 'drills');
const PRACTICE_SKIP = new Set(['index.ts', 'manifest.ts']);

function checkChallenge(c: Challenge, lesson: Lesson, out: string[]): void {
  const langs: Language[] = ['python', 'typescript'];
  for (const l of langs) {
    if (!IDENT.test(c.entry[l] ?? '')) out.push(`challenge: entry.${l} "${c.entry[l]}" is not a valid name`);
  }
  if (c.compare && (typeof c.compare !== 'string' || !['exact', 'anyOrder', 'anyOrderNested'].includes(c.compare))) out.push(`challenge: unknown compare ${JSON.stringify(c.compare)}`);
  if (c.inPlace !== undefined || c.design || c.codec) out.push('challenge: inPlace, design and codec are for practice problems only');
  if (c.tests.length < 5 || c.tests.length > 8) out.push(`challenge: ${c.tests.length} tests, needs 5 to 8`);
  if (c.hints.length < 2 || c.hints.length > 3) out.push(`challenge: ${c.hints.length} hints, needs 2 or 3`);
  if (c.timeoutMs !== undefined && !(c.timeoutMs > 0)) out.push('challenge: timeoutMs must be positive');
  const names = new Set<string>();
  c.tests.forEach((t, i) => {
    if (names.has(t.name)) out.push(`challenge: duplicate test name "${t.name}"`);
    names.add(t.name);
    if (t.args.length !== c.params.length) out.push(`test ${i + 1} "${t.name}": ${t.args.length} args for ${c.params.length} params`);
    c.params.forEach((p, j) => {
      if (p.type !== 'json' && !Array.isArray(t.args[j])) out.push(`test ${i + 1} "${t.name}": ${p.name} must be an array for type ${p.type}`);
    });
  });

  // The first tests match problem.examples. Checked where the example text parses as JSON.
  const ex = lesson.problem.examples;
  if (ex.length > c.tests.length) out.push(`challenge: ${ex.length} examples but only ${c.tests.length} tests`);
  ex.forEach((e, i) => {
    const t = c.tests[i];
    if (!t) return;
    const parse = (s: string): Json | undefined => {
      try {
        return JSON.parse(s) as Json;
      } catch {
        return undefined;
      }
    };
    const expected = parse(e.output);
    if (expected !== undefined && !compareValues(expected, t.expected, c.compare)) {
      out.push(`example ${i + 1} output ${e.output} does not match test "${t.name}"`);
    }
    let input = e.input;
    for (const p of c.params) input = input.replace(new RegExp(`\\b${p.name}\\s*=\\s*`), '');
    const args = parse(`[${input}]`);
    if (Array.isArray(args) && args.length === t.args.length && !compareValues(args, t.args)) {
      out.push(`example ${i + 1} input does not match test "${t.name}" args`);
    }
  });
}

function checkLesson(lesson: Lesson, slug: string): string[] {
  const out: string[] = [];
  if (lesson.slug !== slug) out.push(`slug "${lesson.slug}" does not match file name`);
  if (!allLessonSlugs.includes(slug)) out.push('slug is not listed in modules.ts');
  if (!['easy', 'medium', 'hard'].includes(lesson.difficulty)) out.push(`unknown difficulty "${lesson.difficulty}"`);
  if (!(lesson.minutes > 0)) out.push('minutes must be positive');
  if (!lesson.problem.statement.length) out.push('problem statement is empty');
  if (!lesson.problem.examples.length) out.push('problem has no examples');

  // Steps, scenes, quizzes, bounds and the Markdown subset in bodies and takeaways.
  checkLessonSteps(lesson, out, { requireComplexity: true });
  checkChallenge(lesson.challenge, lesson, out);

  // Copy rules.
  eachString(lesson, '', (s, at) => {
    if (s.includes(EM_DASH)) out.push(`${at}: contains an em dash`);
    if (/leetify/i.test(s)) out.push(`${at}: contains "Leetify"`);
    // Test data may legitimately be empty (an empty input string), copy may not.
    if (!s.trim() && !at.startsWith('challenge.tests')) out.push(`${at}: empty string`);
  });
  checkMarkdown(lesson.problem.statement, 'problem.statement', out);
  return out;
}

// ---------- running code ----------

/** Every `verify: 'logs'` quiz in a lesson's steps or a quiz workspace, run. */
async function checkLogQuizzes(item: { steps?: Step[]; workspace?: { kind: string } }): Promise<{ problems: string[]; count: number }> {
  const problems: string[] = [];
  let count = 0;
  for (const [i, step] of (item.steps ?? []).entries()) {
    const quiz = step.kind === 'concept' ? step.quiz : undefined;
    if (quiz?.verify !== 'logs') continue;
    count++;
    problems.push(...(await checkLogs(quiz, `step ${i + 1} quiz`)));
  }
  const ws = item.workspace as InterviewItem['workspace'] | undefined;
  if (ws?.kind === 'quiz') {
    for (const [i, q] of (ws.questions ?? []).entries()) {
      if (q.verify !== 'logs') continue;
      count++;
      problems.push(...(await checkLogs(q, `workspace: question ${i + 1}`)));
    }
  }
  return { problems, count };
}

let pyodide: Promise<PyRuntime> | null = null;
function getPyodide(): Promise<PyRuntime> {
  pyodide ??= import('pyodide').then(async ({ loadPyodide }) => (await loadPyodide({ stdout: () => {}, stderr: () => {} })) as unknown as PyRuntime);
  return pyodide;
}

interface Outcome {
  compileError?: string;
  passed: number;
  total: number;
  failures: string[];
}

async function runCode(language: Language, code: string, c: Challenge): Promise<Outcome> {
  const req = buildRequest(c, language, code, 1);
  const msgs: FromWorker[] = [];
  const emit = (m: FromWorker) => msgs.push(m);
  if (language === 'python') runPython(await getPyodide(), req, emit);
  else runJs(req, emit);

  const ce = msgs.find((m) => m.type === 'compile-error');
  if (ce && ce.type === 'compile-error') return { compileError: `${ce.line ? `line ${ce.line}: ` : ''}${ce.message}`, passed: 0, total: c.tests.length, failures: [] };
  let passed = 0;
  const failures: string[] = [];
  for (const m of msgs) {
    if (m.type !== 'test-end') continue;
    const r = judge(c.tests[m.index], m as TestEndMessage, c.compare);
    if (r.status === 'pass') passed++;
    else failures.push(`"${r.name}" ${r.error ? r.error.message : `returned ${JSON.stringify(r.actual)}, expected ${JSON.stringify(r.expected)}`}`);
  }
  return { passed, total: c.tests.length, failures };
}

async function checkCode(lesson: { challenge: Challenge }): Promise<{ problems: string[]; summary: string }> {
  const problems: string[] = [];
  const parts: string[] = [];
  const label: Record<Language, string> = { python: 'py', typescript: 'ts' };
  for (const lang of ['python', 'typescript'] as Language[]) {
    const sol = await runCode(lang, lesson.challenge.solution[lang], lesson.challenge);
    if (sol.compileError) problems.push(`${label[lang]} solution does not compile: ${sol.compileError}`);
    else if (sol.passed !== sol.total) problems.push(`${label[lang]} solution fails ${sol.failures.join(', ')}`);
    const start = await runCode(lang, lesson.challenge.starter[lang], lesson.challenge);
    if (start.compileError) problems.push(`${label[lang]} starter does not compile: ${start.compileError}`);
    else if (start.passed === start.total) problems.push(`${label[lang]} starter passes every test`);
    parts.push(`${label[lang]} ${sol.passed}/${sol.total}, starter ${start.compileError ? 'broken' : `${start.passed}/${start.total}`}`);
  }
  return { problems, summary: parts.join('; ') };
}

// ---------- practice problems ----------

const VALUE_TYPES: ValueType[] = ['json', 'linkedList', 'tree', 'cycleList', 'linkedListArray', 'graph', 'treeNodeRef'];
const PY_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
const isObj = (v: Json): v is { [k: string]: Json } => !!v && typeof v === 'object' && !Array.isArray(v);

/** Why an argument does not fit its value type, or null when it does. */
function argProblem(type: ValueType, v: Json, all: Json[], params: Challenge['params']): string | null {
  switch (type) {
    case 'json':
      return null;
    case 'linkedList':
      return Array.isArray(v) && v.every((x) => x !== null) ? null : 'must be an array of values';
    case 'tree':
      return Array.isArray(v) ? null : 'must be a level-order array';
    case 'cycleList': {
      if (!isObj(v) || !Array.isArray(v.values) || typeof v.pos !== 'number' || Object.keys(v).length !== 2) return 'must be { values: [...], pos: n }';
      const n = v.values.length;
      return Number.isInteger(v.pos) && v.pos >= -1 && v.pos < n ? null : `pos ${v.pos} must be -1 or an index into values`;
    }
    case 'linkedListArray':
      return Array.isArray(v) && v.every((x) => Array.isArray(x)) ? null : 'must be an array of arrays';
    case 'graph': {
      if (!Array.isArray(v) || !v.every((x) => Array.isArray(x))) return 'must be an adjacency list (array of arrays)';
      const adj = v as Json[][];
      for (let i = 0; i < adj.length; i++) {
        const seen = new Set<number>();
        for (const m of adj[i]) {
          if (typeof m !== 'number' || !Number.isInteger(m) || m < 1 || m > adj.length) return `node ${i + 1} lists neighbor ${JSON.stringify(m)}, not 1 to ${adj.length}`;
          if (m === i + 1) return `node ${i + 1} lists itself`;
          if (seen.has(m)) return `node ${i + 1} lists ${m} twice`;
          seen.add(m);
          if (!(adj[m - 1] as number[]).includes(i + 1)) return `edge ${i + 1} to ${m} is not listed both ways`;
        }
      }
      return null;
    }
    case 'treeNodeRef': {
      if (v === null) return null;
      const t = params.findIndex((p) => p.type === 'tree');
      if (t < 0) return 'needs a tree param to point into';
      const values = all[t];
      return Array.isArray(values) && values.filter((x) => x === v).length === 1 ? null : `value ${JSON.stringify(v)} must appear exactly once in ${params[t].name}`;
    }
  }
}

/** "a = [1, 2], b = 3" -> { a: [1, 2], b: 3 }. Throws when a part is not `name = JSON`. */
function parseExampleInput(text: string): Record<string, Json> {
  const parts: string[] = [];
  let depth = 0;
  let quote = false;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === '"') quote = false;
      continue;
    }
    if (ch === '"') quote = true;
    else if ('[{('.includes(ch)) depth++;
    else if (']})'.includes(ch)) depth--;
    else if (ch === ',' && depth === 0 && /^\s*[A-Za-z_]\w*\s*=(?!=)/.test(text.slice(i + 1))) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  parts.push(text.slice(from));
  const out: Record<string, Json> = {};
  for (const part of parts) {
    const m = /^\s*([A-Za-z_]\w*)\s*=\s*([\s\S]*)$/.exec(part);
    if (!m) throw new Error(`"${part.trim()}" is not name = value`);
    try {
      out[m[1]] = JSON.parse(m[2]) as Json;
    } catch {
      throw new Error(`${m[1]} = ${m[2].trim()} is not JSON`);
    }
  }
  return out;
}

/** The test args an example's input describes. A cycleList param reads `head = [..], pos = n`. */
function exampleArgs(text: string, params: Challenge['params']): Json[] {
  const named = parseExampleInput(text);
  const used = new Set<string>();
  const args = params.map((p) => {
    if (!(p.name in named)) throw new Error(`no ${p.name}`);
    used.add(p.name);
    if (p.type !== 'cycleList') return named[p.name];
    if (!('pos' in named)) throw new Error('a cycle list example needs pos = n');
    used.add('pos');
    return { values: named[p.name], pos: named.pos };
  });
  const extra = Object.keys(named).filter((k) => !used.has(k));
  if (extra.length) throw new Error(`unexpected ${extra.join(', ')}`);
  return args;
}

function checkPracticeChallenge(p: PracticeProblem, entry: PracticeEntry, out: string[]): void {
  const c = p.challenge;
  const err = (m: string) => out.push(`challenge: ${m}`);
  const modes = [c.inPlace !== undefined && 'inPlace', c.design && 'design', c.codec && 'codec'].filter(Boolean);
  if (modes.length > 1) err(`uses ${modes.join(' and ')}, pick one`);

  // Entry naming: the manifest's names, snake_case for Python and camelCase for TS, or the class name.
  const cls = c.design?.className ?? c.codec?.className;
  if (cls !== undefined) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(cls)) err(`class name "${cls}" must be PascalCase`);
    if (c.entry.python !== cls || c.entry.typescript !== cls) err(`entry must be the class name "${cls}" in both languages`);
  } else {
    if (!/^[a-z][a-z0-9_]*$/.test(c.entry.python ?? '')) err(`entry.python "${c.entry.python}" must be snake_case`);
    if (!/^[a-z][A-Za-z0-9]*$/.test(c.entry.typescript ?? '')) err(`entry.typescript "${c.entry.typescript}" must be camelCase`);
  }
  if (c.entry.python !== entry.py) err(`entry.python "${c.entry.python}" must be "${entry.py}" (manifest)`);
  if (c.entry.typescript !== entry.ts) err(`entry.typescript "${c.entry.typescript}" must be "${entry.ts}" (manifest)`);

  // Types and compare.
  c.params.forEach((q, i) => {
    if (!PY_NAME.test(q.name)) err(`param ${i + 1} name "${q.name}" is not a valid name`);
    if (!VALUE_TYPES.includes(q.type)) err(`param ${q.name} has unknown type "${q.type}"`);
  });
  if (new Set(c.params.map((q) => q.name)).size !== c.params.length) err('param names repeat');
  if (!VALUE_TYPES.includes(c.returns)) err(`unknown returns "${c.returns}"`);
  const validator = typeof c.compare === 'object' ? c.compare.validator : undefined;
  if (typeof c.compare === 'object') {
    if (!validator || !(validator in validators)) err(`unknown validator ${JSON.stringify(c.compare)}`);
  } else if (c.compare !== undefined && !['exact', 'anyOrder', 'anyOrderNested'].includes(c.compare)) err(`unknown compare "${c.compare}"`);

  // Counts.
  if (c.tests.length < 5 || c.tests.length > 10) err(`${c.tests.length} tests, needs 5 to 10`);
  if (c.hints.length < 2 || c.hints.length > 3) err(`${c.hints.length} hints, needs 2 or 3`);
  if (c.timeoutMs !== undefined && !(c.timeoutMs > 0)) err('timeoutMs must be positive');

  // Mode shapes.
  if (c.inPlace !== undefined && !(Number.isInteger(c.inPlace) && c.inPlace >= 0 && c.inPlace < c.params.length)) err(`inPlace ${c.inPlace} is not a param index`);
  if (c.design) {
    const ok = c.params.length === 2 && c.params[0].name === 'operations' && c.params[1].name === 'args' && c.params.every((q) => q.type === 'json');
    if (!ok) err('design params must be [{ name: "operations", type: "json" }, { name: "args", type: "json" }]');
    if (c.returns !== 'json') err('design returns must be "json"');
  }
  if (c.codec) {
    const { encode, decode, valueType } = c.codec;
    if (!IDENT.test(encode) || !IDENT.test(decode) || encode === decode) err('codec encode and decode must be two different method names');
    if (!VALUE_TYPES.includes(valueType) || valueType === 'treeNodeRef') err(`codec valueType "${valueType}" is not supported`);
    if (c.params.length !== 1 || c.params[0].type !== valueType) err(`codec params must be one param of type "${valueType}"`);
    if (c.returns !== valueType) err(`codec returns must be "${valueType}"`);
  }

  // Tests.
  const names = new Set<string>();
  c.tests.forEach((t, i) => {
    const at = `test ${i + 1} "${t.name}"`;
    if (!t.name.trim()) err(`test ${i + 1} has no name`);
    if (names.has(t.name)) err(`duplicate test name "${t.name}"`);
    names.add(t.name);
    if (t.args.length !== c.params.length) {
      err(`${at}: ${t.args.length} args for ${c.params.length} params`);
      return;
    }
    c.params.forEach((q, j) => {
      const why = VALUE_TYPES.includes(q.type) ? argProblem(q.type, t.args[j], t.args, c.params) : null;
      if (why) err(`${at}: ${q.name} ${why}`);
    });
    if (c.design) {
      const [ops, args] = t.args as [Json, Json];
      const opsOk = Array.isArray(ops) && ops.length > 0 && ops.every((o) => typeof o === 'string');
      const argsOk = Array.isArray(args) && args.every((a) => Array.isArray(a));
      if (!opsOk || !argsOk) err(`${at}: args must be [operations: string[], args: unknown[][]]`);
      else {
        if (ops[0] !== c.design.className) err(`${at}: operations[0] must be the constructor "${c.design.className}"`);
        if (args.length !== ops.length) err(`${at}: ${ops.length} operations but ${args.length} arg lists`);
        if (!Array.isArray(t.expected) || t.expected.length !== ops.length) err(`${at}: expected must hold one result per operation`);
        else if (t.expected[0] !== null) err(`${at}: expected[0] (the constructor) must be null`);
      }
    }
    if (c.codec && !jsonEqual(t.expected, t.args[0])) err(`${at}: a codec test expects its input back`);
    if (validator && validators[validator] && !compareValues(t.expected, t.expected, c.compare, t.args)) err(`${at}: expected ${JSON.stringify(t.expected)} does not pass the ${validator} validator`);
  });

  // The first tests are the examples, input and output.
  const ex = p.problem.examples;
  if (ex.length > c.tests.length) err(`${ex.length} examples but only ${c.tests.length} tests`);
  ex.forEach((e, i) => {
    const t = c.tests[i];
    if (!t) return;
    let expected: Json;
    try {
      expected = JSON.parse(e.output) as Json;
    } catch {
      out.push(`example ${i + 1}: output ${e.output} is not JSON`);
      return;
    }
    const same = validator ? jsonEqual(expected, t.expected) : compareValues(expected, t.expected, c.compare);
    if (!same) out.push(`example ${i + 1}: output ${e.output} does not match test "${t.name}"`);
    try {
      const args = exampleArgs(e.input, c.params);
      if (!jsonEqual(args, t.args)) out.push(`example ${i + 1}: input does not match test "${t.name}" args`);
    } catch (x) {
      out.push(`example ${i + 1}: input must read as name = JSON pairs, one per param (${x instanceof Error ? x.message : String(x)})`);
    }
  });
}

function checkPractice(p: PracticeProblem, slug: string, source: string): string[] {
  const out: string[] = [];
  if (p.slug !== slug) out.push(`slug "${p.slug}" does not match file name`);
  const entry = manifest.find((e) => e.slug === slug);
  if (!entry) {
    out.push('slug is not in the practice manifest');
    return out;
  }
  if (entry.lesson) out.push(`has a lesson ("${entry.lesson}"), so it must not have a practice file`);
  if (p.source?.leetcode !== entry.lc) out.push(`source.leetcode must be ${entry.lc}`);
  if (p.source?.title !== entry.title) out.push(`source.title must be "${entry.title}"`);
  if (p.title !== entry.title) out.push(`title must be "${entry.title}"`);
  if (p.difficulty !== entry.difficulty) out.push(`difficulty must be "${entry.difficulty}"`);
  if (p.category !== entry.category) out.push(`category must be "${entry.category}"`);
  if (p.pattern !== undefined && (typeof p.pattern !== 'string' || words(p.pattern) > 4)) out.push('pattern must be a short tag of 4 words or fewer');

  const w = totalWords(p.problem.statement);
  if (w < 30 || w > 160) out.push(`problem statement has ${w} words, needs 30 to 160`);
  if (!p.problem.examples.length) out.push('problem has no examples');
  if (!p.problem.constraints.length) out.push('problem has no constraints');
  checkPracticeChallenge(p, entry, out);

  // Copy rules, on the values and on the raw file (comments and code included).
  eachString(p, '', (s, at) => {
    if (!s.trim() && !at.startsWith('challenge.tests')) out.push(`${at}: empty string`);
  });
  for (const [i, line] of source.split('\n').entries()) {
    if (line.includes(EM_DASH)) out.push(`line ${i + 1}: contains an em dash`);
    if (line.includes(EN_DASH)) out.push(`line ${i + 1}: contains an en dash`);
    if (/leetify/i.test(line)) out.push(`line ${i + 1}: contains "Leetify"`);
  }
  for (const para of p.problem.statement) {
    if (/^\s*#/m.test(para)) out.push('problem.statement: Markdown headings are not allowed');
    if (/!\[/.test(para)) out.push('problem.statement: Markdown images are not allowed');
    if (/<\/?[a-z][^>]*>/i.test(para)) out.push('problem.statement: HTML is not allowed');
  }
  return out;
}

/** The manifest itself: 75 unique slugs, every lesson it names exists, every practice file is listed. */
function checkManifest(practiceFiles: string[]): string[] {
  const out: string[] = [];
  const slugs = new Set<string>();
  for (const e of manifest) {
    if (slugs.has(e.slug)) out.push(`duplicate slug "${e.slug}"`);
    slugs.add(e.slug);
    if (e.lesson) {
      if (!allLessonSlugs.includes(e.lesson)) out.push(`${e.slug}: lesson "${e.lesson}" is not in modules.ts`);
    }
  }
  if (manifest.length !== 75) out.push(`${manifest.length} entries, expected 75`);
  for (const f of practiceFiles) if (!slugs.has(f.replace(/\.ts$/, ''))) out.push(`${f} is not in the manifest`);
  return out;
}

// ---------- main ----------

async function checkFile(kind: 'lesson' | 'practice', dir: string, file: string): Promise<boolean> {
  const slug = file.replace(/\.ts$/, '');
  let problems: string[] = [];
  let summary = '';
  try {
    const full = path.join(dir, file);
    const mod = (await import(pathToFileURL(full).href)) as { default?: Lesson & PracticeProblem };
    const item = mod.default;
    if (!item) problems.push('no default export');
    else {
      problems = kind === 'lesson' ? checkLesson(item, slug) : checkPractice(item, slug, await readFile(full, 'utf8'));
      if (kind === 'lesson') {
        for (const [i, line] of (await readFile(full, 'utf8')).split('\n').entries()) {
          if (line.includes(EN_DASH)) problems.push(`line ${i + 1}: contains an en dash`);
        }
      }
      const code = await checkCode(item);
      problems.push(...code.problems);
      summary = code.summary;
      if (kind === 'lesson') {
        const logs = await checkLogQuizzes(item);
        problems.push(...logs.problems);
        if (logs.count) summary += `; ${logs.count} logs ${logs.count === 1 ? 'quiz' : 'quizzes'} run`;
      }
    }
  } catch (e) {
    problems.push(`crashed: ${e instanceof Error ? e.message : String(e)}`);
  }
  const label = kind === 'practice' ? `practice/${slug}` : slug;
  if (problems.length) console.error(`FAIL ${label}: ${problems.join('; ')}`);
  else console.log(`OK   ${label} (${summary})`);
  return problems.length === 0;
}

// ---------- interview lessons and drills (SPEC 10.2) ----------

type Checker = (ws: CodeWorkspace | TestingWorkspace | UiWorkspace) => Promise<string[]>;
const checkers = new Map<string, Promise<Checker>>();

/**
 * The per-kind checker that runs the workspace's reference code. Imported on demand so this script
 * still runs when a workspace engine is missing or broken: only files of that kind fail.
 */
function checkerFor(kind: 'code' | 'testing' | 'ui'): Promise<Checker> {
  const which = kind === 'ui' ? 'ui' : 'code';
  let p = checkers.get(which);
  if (!p) {
    p =
      which === 'ui'
        ? import('../src/interview/ui/check.ts').then((m) => m.checkUiWorkspace as Checker)
        : import('../src/interview/code/check.ts').then((m) => m.checkCodeWorkspace as Checker);
    checkers.set(which, p);
  }
  return p;
}

async function checkInterviewFile(kind: 'lesson' | 'drill', dir: string, file: string): Promise<boolean> {
  const slug = file.replace(/\.ts$/, '');
  const problems: string[] = [];
  let summary = '';
  try {
    const full = path.join(dir, file);
    const mod = (await import(pathToFileURL(full).href)) as { default?: InterviewItem };
    const item = mod.default;
    if (!item) problems.push('no default export');
    else {
      problems.push(...checkInterviewItem(item, slug, kind, await readFile(full, 'utf8')));
      const ws = item.workspace;
      const parts = [ws?.kind ?? 'no workspace', kind === 'lesson' && 'steps' in item ? `${item.steps.length} steps` : ''];
      if (ws && (ws.kind === 'code' || ws.kind === 'testing' || ws.kind === 'ui')) {
        try {
          const found = await (await checkerFor(ws.kind))(ws);
          problems.push(...found.map((m) => `workspace: ${m}`));
          parts.push('reference code checked');
        } catch (e) {
          problems.push(`the ${ws.kind} workspace checker failed: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      if (ws?.kind === 'quiz') parts.push(`${ws.questions?.length ?? 0} questions`);
      const logs = await checkLogQuizzes(item);
      problems.push(...logs.problems);
      if (logs.count) parts.push(`${logs.count} logs ${logs.count === 1 ? 'question' : 'questions'} run`);
      summary = parts.filter(Boolean).join(', ');
    }
  } catch (e) {
    problems.push(`crashed: ${e instanceof Error ? e.message : String(e)}`);
  }
  const label = `interview/${slug}`;
  if (problems.length) console.error(`FAIL ${label}: ${problems.join('; ')}`);
  else console.log(`OK   ${label} (${summary})`);
  return problems.length === 0;
}

const tsFiles = async (dir: string, skip = new Set<string>()) =>
  (await readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith('.ts') && !skip.has(f)).sort();

async function main(): Promise<void> {
  const only = process.argv[2];
  const lessonFiles = await tsFiles(lessonsDir);
  const practiceFiles = await tsFiles(practiceDir, PRACTICE_SKIP);
  const interviewLessonFiles = await tsFiles(interviewLessonsDir);
  const interviewDrillFiles = await tsFiles(interviewDrillsDir);
  let failed = 0;
  let checked = 0;
  const wanted = (file: string) => !only || file === `${only}.ts`;

  for (const file of lessonFiles.filter(wanted)) {
    checked++;
    if (!(await checkFile('lesson', lessonsDir, file))) failed++;
  }
  for (const file of practiceFiles.filter(wanted)) {
    checked++;
    if (!(await checkFile('practice', practiceDir, file))) failed++;
  }
  for (const file of interviewLessonFiles.filter(wanted)) {
    checked++;
    if (!(await checkInterviewFile('lesson', interviewLessonsDir, file))) failed++;
  }
  for (const file of interviewDrillFiles.filter(wanted)) {
    checked++;
    if (!(await checkInterviewFile('drill', interviewDrillsDir, file))) failed++;
  }

  if (!only || manifest.some((e) => e.slug === only)) {
    const problems = checkManifest(practiceFiles);
    const fromLessons = manifest.filter((e) => e.lesson).length;
    if (problems.length) {
      failed++;
      console.error(`FAIL practice manifest: ${problems.join('; ')}`);
    } else {
      console.log(`OK   practice manifest (${manifest.length} problems: ${fromLessons} from lessons, ${practiceFiles.length} written, ${manifest.length - fromLessons - practiceFiles.length} to go)`);
    }
  }

  const interviewEntries = interviewModules.flatMap((m) => m.items);
  if (!only || interviewEntries.some((e) => e.slug === only)) {
    const problems = checkInterviewManifest({ lessons: interviewLessonFiles, drills: interviewDrillFiles });
    const written = interviewLessonFiles.length + interviewDrillFiles.length;
    if (problems.length) {
      failed++;
      console.error(`FAIL interview manifest: ${problems.join('; ')}`);
    } else {
      console.log(`OK   interview manifest (${interviewEntries.length} items in ${interviewModules.length} modules: ${written} written, ${interviewEntries.length - written} to go)`);
    }
  }

  if (only && checked === 0) {
    const entry = manifest.find((e) => e.slug === only);
    const interview = interviewEntries.find((e) => e.slug === only);
    const why = entry?.lesson
      ? `comes from the lesson "${entry.lesson}"; check that slug instead`
      : entry
        ? 'no practice file yet'
        : interview
          ? `no interview ${interview.kind} file yet`
          : 'no lesson, practice or interview file';
    console.error(`FAIL ${only}: ${why}`);
    failed++;
  }
  process.exit(failed ? 1 : 0);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
