// Content rules shared by scripts/check-content.ts and the unit tests (SPEC 4.6, 9.2, 10.2). Pure
// and synchronous: no file reads, no code runs. check-content adds the parts that run reference
// code (LeetCode sandboxes here, interview workspaces through checkCodeWorkspace and checkUiWorkspace).
import type { CellInput, Lesson, Pointer, RecapStep, Scene, Step, Structure } from '../src/content/schema.ts';
import type { DesignWorkspace, InterviewItem, Part, Quiz, QuizWorkspace, ScriptTest, SelfCheck, StoryWorkspace, Workspace } from '../src/content/interview-schema.ts';
import { interviewModules } from '../src/content/interview/modules.ts';
import { composeLesson } from '../src/visual/compose.ts';
import { scenesForLesson } from '../src/lesson/scenes.ts';

export const EM_DASH = '\u2014';
export const EN_DASH = '\u2013';

// ---------- helpers ----------

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
export const totalWords = (xs: string[]) => xs.reduce((n, s) => n + words(s), 0);
const cellValue = (c: CellInput) => (typeof c === 'object' ? c.value : c);
export const IDENT = /^[A-Za-z_$][\w$]*$/;

/** Walk every string in a content value with a readable path. */
export function eachString(v: unknown, at: string, fn: (s: string, at: string) => void): void {
  if (typeof v === 'string') fn(v, at);
  else if (Array.isArray(v)) v.forEach((x, i) => eachString(x, `${at}[${i}]`, fn));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) eachString(x, at ? `${at}.${k}` : k, fn);
}

/** The Markdown subset: no headings, images or HTML. */
export function checkMarkdown(paras: string[], at: string, out: string[]): void {
  for (const p of paras) {
    if (/^\s*#/m.test(p)) out.push(`${at}: Markdown headings are not allowed`);
    if (/!\[/.test(p)) out.push(`${at}: Markdown images are not allowed`);
    if (/<\/?[a-z][^>]*>/i.test(p)) out.push(`${at}: HTML is not allowed`);
  }
}

// ---------- schema, size and reference rules ----------

/**
 * Hash map text limits. Entries sit 1.5 tiles (48 px) apart on screen and text is mono: keys at
 * 12 px (7.2 px a character) and values at 10 px (6 px a character), boosted on phones. Past these
 * lengths the text spills off its block's top face onto the next entry.
 */
export const HASHMAP_KEY_MAX = 6;
export const HASHMAP_VALUE_MAX = 8;

export function checkStructure(s: Structure, where: string, out: string[]): void {
  const err = (m: string) => out.push(`${where} ${s.kind} "${s.id}": ${m}`);
  const cellText = (v: string | number, what: string) => {
    if (String(v).length > 4) err(`${what} "${v}" is longer than 4 characters`);
  };
  const checkCell = (c: CellInput, what: string) => {
    cellText(cellValue(c), what);
    if (typeof c === 'object' && c.h !== undefined && !(Number.isInteger(c.h) && c.h >= 0 && c.h <= 4)) err(`${what} h=${c.h} must be 0 to 4`);
  };
  const uniqueIds = (ids: string[], what: string) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) err(`duplicate ${what} id "${id}"`);
      seen.add(id);
    }
    return seen;
  };
  const checkPointers = (ps: Pointer[] | undefined, resolves: (at: number | string) => boolean) => {
    uniqueIds((ps ?? []).map((p) => p.id), 'pointer');
    for (const p of ps ?? []) if (!resolves(p.at)) err(`pointer "${p.id}" points at missing "${p.at}"`);
  };

  switch (s.kind) {
    case 'array': {
      if (s.cells.length > 10) err(`has ${s.cells.length} cells, max 10`);
      s.cells.forEach((c, i) => checkCell(c, `cell ${i}`));
      const ids = uniqueIds(s.cells.flatMap((c) => (typeof c === 'object' && c.id ? [c.id] : [])), 'cell');
      checkPointers(s.pointers, (at) => (typeof at === 'number' ? Number.isInteger(at) && at >= 0 && at < s.cells.length : ids.has(at)));
      if (s.window) {
        const [a, b] = s.window;
        if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 0 && a <= b && b < s.cells.length)) err(`window [${a}, ${b}] is outside the cells`);
      }
      if (s.variant === 'bars' && s.cells.some((c) => typeof cellValue(c) !== 'number')) err('bars need numeric values');
      break;
    }
    case 'hashmap':
      if (s.entries.length > 8) err(`has ${s.entries.length} entries, max 8`);
      uniqueIds(s.entries.map((e) => String(e.key)), 'key');
      for (const e of s.entries) {
        const key = String(e.key);
        if (key.length > HASHMAP_KEY_MAX) err(`key "${key}" is longer than ${HASHMAP_KEY_MAX} characters`);
        if (e.value !== undefined && String(e.value).length > HASHMAP_VALUE_MAX) err(`value "${e.value}" of key "${key}" is longer than ${HASHMAP_VALUE_MAX} characters`);
      }
      break;
    case 'stack':
    case 'queue':
      if (s.items.length > 6) err(`has ${s.items.length} items, max 6`);
      s.items.forEach((c, i) => checkCell(c, `item ${i}`));
      uniqueIds(s.items.flatMap((c) => (typeof c === 'object' && c.id ? [c.id] : [])), 'item');
      break;
    case 'linkedList': {
      if (s.nodes.length > 6) err(`has ${s.nodes.length} nodes, max 6`);
      const ids = uniqueIds(s.nodes.map((n) => n.id), 'node');
      for (const n of s.nodes) {
        cellText(n.value, `node "${n.id}" value`);
        if (n.next != null && !ids.has(n.next)) err(`node "${n.id}" next points at missing "${n.next}"`);
      }
      checkPointers(s.pointers, (at) => (typeof at === 'number' ? at >= 0 && at < s.nodes.length : ids.has(at)));
      break;
    }
    case 'tree': {
      if (s.nodes.length > 9) err(`has ${s.nodes.length} nodes, max 9`);
      const ids = uniqueIds(s.nodes.map((n) => n.id), 'node');
      const byId = new Map(s.nodes.map((n) => [n.id, n]));
      for (const n of s.nodes) {
        cellText(n.value, `node "${n.id}" value`);
        if (n.left !== undefined && !ids.has(n.left)) err(`node "${n.id}" left points at missing "${n.left}"`);
        if (n.right !== undefined && !ids.has(n.right)) err(`node "${n.id}" right points at missing "${n.right}"`);
      }
      if (s.root !== null && !ids.has(s.root)) err(`root points at missing "${s.root}"`);
      if (s.root !== null && byId.has(s.root)) {
        // Depth and cycle check from the root.
        const visited = new Set<string>();
        const depth = (id: string | undefined, d: number): number => {
          if (id === undefined || !byId.has(id)) return d - 1;
          if (visited.has(id)) {
            err(`node "${id}" is reached twice (not a tree)`);
            return d;
          }
          visited.add(id);
          const n = byId.get(id)!;
          return Math.max(depth(n.left, d + 1), depth(n.right, d + 1));
        };
        const levels = depth(s.root, 1);
        if (levels > 4) err(`is ${levels} levels deep, max 4`);
      }
      checkPointers(s.pointers, (at) => ids.has(String(at)));
      break;
    }
    case 'graph': {
      const ids = uniqueIds(s.nodes.map((n) => n.id), 'node');
      const spots = new Set<string>();
      for (const n of s.nodes) {
        if (n.value !== undefined) cellText(n.value, `node "${n.id}" value`);
        const [c, r] = n.at;
        if (!(Number.isInteger(c) && Number.isInteger(r) && c >= 0 && c < 5 && r >= 0 && r < 4)) err(`node "${n.id}" at [${c}, ${r}] is outside the 5 by 4 grid`);
        if (spots.has(`${c},${r}`)) err(`two nodes share [${c}, ${r}]`);
        spots.add(`${c},${r}`);
      }
      for (const e of s.edges) {
        if (!ids.has(e.from)) err(`edge from missing "${e.from}"`);
        if (!ids.has(e.to)) err(`edge to missing "${e.to}"`);
      }
      checkPointers(s.pointers, (at) => ids.has(String(at)));
      break;
    }
    case 'grid': {
      const rows = s.rows.length;
      const cols = Math.max(0, ...s.rows.map((r) => r.length));
      if (rows > 6 || cols > 6) err(`is ${rows} by ${cols}, max 6 by 6`);
      if (s.rows.some((r) => r.length !== cols)) err('rows have different lengths');
      s.rows.forEach((r, ri) => r.forEach((c, ci) => checkCell(c, `cell ${ri},${ci}`)));
      uniqueIds((s.pointers ?? []).map((p) => p.id), 'pointer');
      for (const p of s.pointers ?? []) {
        const [r, c] = p.at;
        if (!(r >= 0 && r < rows && c >= 0 && c < (s.rows[r]?.length ?? 0))) err(`pointer "${p.id}" at [${r}, ${c}] is outside the grid`);
      }
      break;
    }
  }
}

export function checkScene(scene: Scene, where: string, out: string[]): void {
  if (!scene.structures.length) out.push(`${where}: scene has no structures`);
  const ids = new Set<string>();
  for (const s of scene.structures) {
    if (ids.has(s.id)) out.push(`${where}: duplicate structure id "${s.id}"`);
    ids.add(s.id);
    checkStructure(s, where, out);
  }
  if (scene.structures[0]?.beside) out.push(`${where}: the first structure cannot be "beside"`);
}

const SCENE_MAX = 480;

/** The whole lesson's scenes, composed by the visual engine, fit 480 by 480; flow and Leet keys exist. */
export function checkSceneBounds(lesson: { steps: Step[] }, out: string[]): void {
  const scenes = scenesForLesson(lesson);
  let composed;
  try {
    composed = composeLesson(scenes);
  } catch (e) {
    out.push(`scenes: compose failed: ${e instanceof Error ? e.message : String(e)}`);
    return;
  }
  const { w, h } = composed.bounds;
  if (w > SCENE_MAX || h > SCENE_MAX) {
    out.push(`scenes: composed bounds ${Math.ceil(w)} by ${Math.ceil(h)} px exceed ${SCENE_MAX} by ${SCENE_MAX} (try \`beside\` or fewer cells)`);
  }
  lesson.steps.forEach((step, i) => {
    const scene = 'scene' in step ? step.scene : undefined;
    if (!scene) return;
    const c = composed.scenes[i];
    const keys = new Set([...c.blocks.map((b) => b.key), ...c.markers.map((m) => m.key)]);
    for (const f of scene.flows ?? []) {
      for (const k of [f.from, f.to]) if (!keys.has(k)) out.push(`step ${i + 1}: flow key "${k}" is not an element in the scene`);
    }
    if (scene.leet?.at && !keys.has(scene.leet.at)) out.push(`step ${i + 1}: leet.at "${scene.leet.at}" is not an element in the scene`);
  });
}

/** A concept step's quiz (SPEC 10.2): 2 to 4 options, a valid answer, a short explanation. */
export function checkQuiz(q: Quiz, where: string, out: string[]): void {
  const err = (m: string) => out.push(`${where} quiz: ${m}`);
  if (typeof q.question !== 'string' || !q.question.trim()) err('question is empty');
  if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) err(`${q.options?.length ?? 0} options, needs 2 to 4`);
  else {
    if (new Set(q.options).size !== q.options.length) err('options repeat');
    if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)) err(`answer ${q.answer} is not an option index`);
  }
  if (typeof q.explain !== 'string' || !q.explain.trim()) err('explain is empty');
  else if (words(q.explain) > 40) err(`explain has ${words(q.explain)} words, max 40`);
  if (q.code !== undefined && q.code.split('\n').length > 12) err('code is longer than 12 lines');
  if (q.verify !== undefined && q.verify !== 'logs') err(`verify "${q.verify}" must be "logs"`);
  if (q.verify === 'logs' && !q.code?.trim()) err('verify "logs" needs code');
  checkMarkdown([q.question, q.explain], `${where} quiz`, out);
}

export function checkStep(step: Step, i: number, out: string[], opts: { requireComplexity: boolean }): void {
  const where = `step ${i + 1}`;
  if (words(step.title) > 6) out.push(`${where}: title "${step.title}" has more than 6 words`);
  const w = totalWords(step.body);
  const [min, max] = step.kind === 'concept' ? [25, 80] : [10, 80];
  if (w < min || w > max) out.push(`${where}: body has ${w} words, needs ${min} to ${max}`);
  if (step.leet && words(step.leet.says) > 20) out.push(`${where}: Leet says more than 20 words`);
  if (step.kind === 'concept') {
    checkScene(step.scene, where, out);
    if (step.quiz) checkQuiz(step.quiz, where, out);
  }
  if (step.kind === 'recap') {
    if (step.takeaways.length < 3 || step.takeaways.length > 5) out.push(`${where}: ${step.takeaways.length} takeaways, needs 3 to 5`);
    if (step.scene) checkScene(step.scene, where, out);
    if (opts.requireComplexity && !(step.complexity?.time?.trim() && step.complexity?.space?.trim())) out.push(`${where}: recap needs complexity { time, space }`);
  }
}

/** Lesson-level step rules shared by LeetCode and interview lessons (SPEC 2.1, 2.2). */
export function checkLessonSteps(lesson: Pick<Lesson, 'steps' | 'youllLearn'>, out: string[], opts: { requireComplexity: boolean }): void {
  if (lesson.youllLearn.length < 3 || lesson.youllLearn.length > 4) out.push(`youllLearn has ${lesson.youllLearn.length} items, needs 3 or 4`);
  const steps = lesson.steps;
  if (steps.length < 5 || steps.length > 10) out.push(`${steps.length} steps, needs 5 to 10`);
  const challenges = steps.filter((s) => s.kind === 'challenge').length;
  if (challenges !== 1) out.push(`${challenges} challenge steps, needs exactly 1`);
  if (steps[steps.length - 1]?.kind !== 'recap') out.push('the last step must be the recap');
  if (steps.filter((s) => s.kind === 'recap').length !== 1) out.push('needs exactly one recap step');
  const leets = steps.filter((s) => s.leet).length;
  if (leets > 4) out.push(`Leet speaks on ${leets} steps, max 4`);
  steps.forEach((s, i) => checkStep(s, i, out, opts));
  checkSceneBounds(lesson, out);
  for (const [i, s] of steps.entries()) {
    checkMarkdown(s.body, `step ${i + 1} body`, out);
    if (s.kind === 'recap') checkMarkdown((s as RecapStep).takeaways, `step ${i + 1} takeaways`, out);
  }
}

// ---------- copy rules on a raw file ----------

/**
 * Interview copy never names a real company (SPEC 10): questions are not attributed to anyone and
 * example stories use fictional companies. Case-sensitive, whole words, so "meta" in code is fine.
 */
export const COMPANY_NAMES = [
  'Google', 'Alphabet', 'Meta', 'Facebook', 'Instagram', 'Amazon', 'Microsoft', 'Netflix', 'Stripe', 'Airbnb', 'Uber',
  'Lyft', 'Anthropic', 'OpenAI', 'Shopify', 'Atlassian', 'Canva', 'Figma', 'Spotify', 'Vercel', 'Palantir', 'Monzo',
  'Revolut', 'Deliveroo', 'Datadog', 'Salesforce', 'Twitter', 'Dropbox', 'Coinbase', 'Bloomberg',
];
const COMPANY_RE = new RegExp(`\\b(${COMPANY_NAMES.join('|')})\\b`);

/** No em or en dashes and no "Leetify" on any line, comments and code included. `companies` adds the name check. */
export function checkSourceCopy(source: string, out: string[], opts: { companies?: boolean } = {}): void {
  for (const [i, line] of source.split('\n').entries()) {
    if (line.includes(EM_DASH)) out.push(`line ${i + 1}: contains an em dash`);
    if (line.includes(EN_DASH)) out.push(`line ${i + 1}: contains an en dash`);
    if (/leetify/i.test(line)) out.push(`line ${i + 1}: contains "Leetify"`);
    const company = opts.companies ? COMPANY_RE.exec(line) : null;
    if (company) out.push(`line ${i + 1}: names "${company[1]}"; use a fictional company and never attribute a question`);
  }
}

// ---------- interview section (SPEC 10.2) ----------

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const range = (n: number, min: number, max: number) => n >= min && n <= max;

function checkParts(parts: Part<ScriptTest>[], out: string[]): void {
  const err = (m: string) => out.push(`workspace: ${m}`);
  if (!Array.isArray(parts) || !range(parts.length, 1, 4)) {
    err(`${parts?.length ?? 0} parts, needs 1 to 4`);
    return;
  }
  const names = new Set<string>();
  parts.forEach((p, i) => {
    const at = `part ${i + 1}`;
    if (!p.title?.trim()) err(`${at} has no title`);
    else if (words(p.title) > 6) err(`${at} title "${p.title}" has more than 6 words`);
    const w = totalWords(p.brief ?? []);
    if (!range(w, 15, 90)) err(`${at} brief has ${w} words, needs 15 to 90`);
    checkMarkdown(p.brief ?? [], `workspace ${at} brief`, out);
    if (!range(p.tests?.length ?? 0, 2, 8)) err(`${at} has ${p.tests?.length ?? 0} tests, needs 2 to 8`);
    for (const t of p.tests ?? []) {
      if (!t.name?.trim()) err(`${at} has a test with no name`);
      else if (names.has(t.name)) err(`duplicate test name "${t.name}"`);
      names.add(t.name);
      if (!t.code?.trim()) err(`${at} test "${t.name}" has no code`);
    }
  });
}

function checkScriptOptions(ws: { clock?: string; timeoutMs?: number; hints: string[] }, hintRange: [number, number], out: string[]): void {
  if (ws.clock !== undefined && ws.clock !== 'fake' && ws.clock !== 'real') out.push(`workspace: clock "${ws.clock}" must be "fake" or "real"`);
  if (ws.timeoutMs !== undefined && !(ws.timeoutMs > 0)) out.push('workspace: timeoutMs must be positive');
  const n = ws.hints?.length ?? 0;
  if (!range(n, hintRange[0], hintRange[1])) out.push(`workspace: ${n} hints, needs ${hintRange[0]} to ${hintRange[1]}`);
}

function checkDesign(ws: DesignWorkspace, out: string[]): void {
  const err = (m: string) => out.push(`workspace: ${m}`);
  if (!(Number.isInteger(ws.timeBox) && range(ws.timeBox, 10, 90))) err(`timeBox ${ws.timeBox} must be whole minutes, 10 to 90`);
  if (!range(ws.sections.length, 4, 7)) err(`${ws.sections.length} sections, needs 4 to 7`);
  ws.sections.forEach((s, i) => {
    if (words(s.title) > 6) err(`section ${i + 1} title "${s.title}" has more than 6 words`);
    if (words(s.prompt) > 40) err(`section ${i + 1} prompt has more than 40 words`);
  });
  const points = ws.rubric.reduce((n, g) => n + g.points.length, 0);
  if (!range(points, 8, 20)) err(`rubric has ${points} points, needs 8 to 20`);
  ws.rubric.forEach((g, i) => {
    if (!g.points.length) err(`rubric group ${i + 1} "${g.title}" has no points`);
  });
  const w = totalWords(ws.modelAnswer);
  if (!range(w, 150, 600)) err(`modelAnswer has ${w} words, needs 150 to 600`);
  checkMarkdown(ws.modelAnswer, 'workspace.modelAnswer', out);
  if (!range(ws.followUps.length, 3, 6)) err(`${ws.followUps.length} follow-ups, needs 3 to 6`);
}

function checkStory(ws: StoryWorkspace, out: string[]): void {
  const err = (m: string) => out.push(`workspace: ${m}`);
  if (words(ws.question) > 40) err('question has more than 40 words');
  if (!range(ws.listensFor.length, 3, 5)) err(`${ws.listensFor.length} listensFor points, needs 3 to 5`);
  if (!range(ws.fields.length, 3, 6)) err(`${ws.fields.length} fields, needs 3 to 6`);
  ws.fields.forEach((f, i) => {
    if (words(f.title) > 4) err(`field ${i + 1} title "${f.title}" has more than 4 words`);
    if (words(f.prompt) > 30) err(`field ${i + 1} prompt has more than 30 words`);
  });
  if (!range(ws.rubric.length, 5, 8)) err(`${ws.rubric.length} rubric points, needs 5 to 8`);
  const w = totalWords(ws.example);
  if (!range(w, 120, 350)) err(`example has ${w} words, needs 120 to 350`);
  checkMarkdown(ws.example, 'workspace.example', out);
  if (!range(ws.followUps.length, 3, 5)) err(`${ws.followUps.length} follow-ups, needs 3 to 5`);
}

/** Plain text means none of the Markdown the site renders: code spans, bold, links, list markers or HTML. */
const MARKDOWN_IN_TEXT = /`|\*\*|\[[^\]]*\]\(|^\s*[-*] |<\/?[a-z][^>]*>/i;

export const QUIZ_DRILL_QUESTIONS = 10;

/**
 * A timed quiz (QuizWorkspace): exactly 10 questions in a drill (4 to 15 in a lesson), 2 to 5
 * unique plain-text options, a valid answer, a 15 to 60 word explanation, 5 to 30 minutes and a
 * pass mark of 50 to 100 percent. `verify: 'logs'` is run by check-content (scripts/verify-logs.ts).
 */
export function checkQuizWorkspace(ws: QuizWorkspace, out: string[], opts: { drill: boolean } = { drill: true }): void {
  const err = (m: string) => out.push(`workspace: ${m}`);
  if (!(Number.isInteger(ws.minutes) && range(ws.minutes, 5, 30))) err(`minutes ${ws.minutes} must be whole minutes, 5 to 30`);
  if (!(Number.isInteger(ws.passPercent) && range(ws.passPercent, 50, 100))) err(`passPercent ${ws.passPercent} must be a whole number, 50 to 100`);
  const n = Array.isArray(ws.questions) ? ws.questions.length : 0;
  if (opts.drill ? n !== QUIZ_DRILL_QUESTIONS : !range(n, 4, 15)) err(`${n} questions, needs ${opts.drill ? `exactly ${QUIZ_DRILL_QUESTIONS}` : '4 to 15'}`);
  (ws.questions ?? []).forEach((q, i) => {
    const at = `question ${i + 1}`;
    if (typeof q.question !== 'string' || !q.question.trim()) err(`${at} has no question`);
    const options = Array.isArray(q.options) ? q.options : [];
    if (!range(options.length, 2, 5)) err(`${at} has ${options.length} options, needs 2 to 5`);
    if (new Set(options).size !== options.length) err(`${at} options repeat`);
    options.forEach((o, j) => {
      if (typeof o !== 'string' || !o.trim()) err(`${at} option ${j + 1} is empty`);
      else if (MARKDOWN_IN_TEXT.test(o)) err(`${at} option ${j + 1} "${o}" must be plain text, no Markdown`);
    });
    if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < options.length)) err(`${at} answer ${q.answer} is not an option index`);
    const w = typeof q.explain === 'string' ? words(q.explain) : 0;
    if (!range(w, 15, 60)) err(`${at} explain has ${w} words, needs 15 to 60`);
    if (q.code !== undefined && q.code.split('\n').length > 20) err(`${at} code is longer than 20 lines`);
    if (q.verify !== undefined && q.verify !== 'logs') err(`${at} verify "${q.verify}" must be "logs"`);
    if (q.verify === 'logs' && !q.code?.trim()) err(`${at} verify "logs" needs code`);
    checkMarkdown([q.question ?? '', q.explain ?? ''], `workspace ${at}`, out);
  });
}

/** Modules whose every lesson and drill must carry a `selfCheck`. */
export const SELF_CHECK_REQUIRED = new Set<string>(['react-js-fundamentals']);

/** `selfCheck`: 4 to 8 points and 3 to 5 follow-ups, only under workspaces that show it. */
export function checkSelfCheck(item: Pick<InterviewItem, 'module' | 'selfCheck' | 'workspace'>, out: string[]): void {
  const sc: SelfCheck | undefined = item.selfCheck;
  if (!sc) {
    if (SELF_CHECK_REQUIRED.has(item.module)) out.push(`selfCheck is required in module "${item.module}"`);
    return;
  }
  const kind = item.workspace?.kind;
  if (kind === 'design' || kind === 'story') out.push(`selfCheck: a ${kind} workspace has its own rubric and follow-ups, drop selfCheck`);
  const points = Array.isArray(sc.points) ? sc.points.length : 0;
  const followUps = Array.isArray(sc.followUps) ? sc.followUps.length : 0;
  if (!range(points, 4, 8)) out.push(`selfCheck: ${points} points, needs 4 to 8`);
  if (!range(followUps, 3, 5)) out.push(`selfCheck: ${followUps} follow-ups, needs 3 to 5`);
  if (new Set(sc.points ?? []).size !== points) out.push('selfCheck: points repeat');
}

/** The shape limits documented in interview-schema.ts. Running the code is the per-kind checker's job. */
export function checkWorkspaceShape(ws: Workspace, out: string[], opts: { drill: boolean } = { drill: true }): void {
  const err = (m: string) => out.push(`workspace: ${m}`);
  switch (ws.kind) {
    case 'code':
      if (!Array.isArray(ws.exports) || !ws.exports.length) err('exports is empty');
      for (const e of ws.exports ?? []) if (!IDENT.test(e)) err(`export "${e}" is not a valid name`);
      if (!ws.starter?.trim()) err('starter is empty');
      if (!ws.solution?.trim()) err('solution is empty');
      checkParts(ws.parts, out);
      checkScriptOptions(ws, [2, 3], out);
      break;
    case 'testing': {
      if (!IDENT.test(ws.subject ?? '')) err(`subject "${ws.subject}" is not a valid name`);
      if (!ws.correct?.trim()) err('correct is empty');
      if (!range(ws.mutants?.length ?? 0, 3, 6)) err(`${ws.mutants?.length ?? 0} mutants, needs 3 to 6`);
      const names = new Set<string>();
      for (const m of ws.mutants ?? []) {
        if (!m.name?.trim()) err('a mutant has no name');
        else if (names.has(m.name)) err(`duplicate mutant name "${m.name}"`);
        names.add(m.name);
        if (!m.code?.trim()) err(`mutant "${m.name}" has no code`);
      }
      if (!ws.starter?.trim()) err('starter is empty');
      if (!ws.solution?.trim()) err('solution is empty');
      checkScriptOptions(ws, [1, 3], out);
      break;
    }
    case 'ui':
      for (const which of ['starter', 'solution'] as const) {
        const f = ws[which];
        if (!f || typeof f.html !== 'string' || typeof f.css !== 'string' || typeof f.js !== 'string') err(`${which} needs html, css and js strings`);
      }
      checkParts(ws.parts, out);
      checkScriptOptions(ws, [1, 3], out);
      break;
    case 'design':
      checkDesign(ws, out);
      break;
    case 'story':
      checkStory(ws, out);
      break;
    case 'quiz':
      checkQuizWorkspace(ws, out, opts);
      break;
    default:
      err(`unknown workspace kind "${(ws as { kind?: string }).kind}"`);
  }
}

/** Code-like workspace fields hold code and file text, where an empty string is allowed. */
const CODE_FIELDS = /^workspace\.(starter|solution|setup|correct|mutants|parts\[\d+\]\.tests)/;

/**
 * Everything check-content can say about an interview lesson or drill without running code:
 * manifest match, shape and word limits, steps and scenes for lessons, copy rules on the raw file.
 */
export function checkInterviewItem(item: InterviewItem, slug: string, dirKind: 'lesson' | 'drill', source: string): string[] {
  const out: string[] = [];
  if (item.slug !== slug) out.push(`slug "${item.slug}" does not match file name`);
  if (item.kind !== dirKind) out.push(`kind must be "${dirKind}" for a file in ${dirKind}s/`);
  const module = interviewModules.find((m) => m.items.some((i) => i.slug === slug));
  const entry = module?.items.find((i) => i.slug === slug);
  if (!module || !entry) {
    out.push('slug is not in the interview manifest (src/content/interview/modules.ts)');
    return out;
  }
  if (item.title !== entry.title) out.push(`title must be "${entry.title}" (manifest)`);
  if (entry.kind !== dirKind) out.push(`the manifest lists it as a ${entry.kind}`);
  if (item.module !== module.slug) out.push(`module must be "${module.slug}" (manifest)`);
  if (item.workspace?.kind !== entry.workspace) out.push(`workspace kind must be "${entry.workspace}" (manifest)`);
  if (typeof item.topic !== 'string' || !item.topic.trim() || words(item.topic) > 4) out.push('topic must be a short tag of 4 words or fewer');
  if (!DIFFICULTIES.includes(item.difficulty)) out.push(`unknown difficulty "${item.difficulty}"`);
  if (!(Number.isInteger(item.minutes) && item.minutes > 0)) out.push('minutes must be a positive whole number');

  const w = totalWords(item.problem?.statement ?? []);
  if (!range(w, 30, 200)) out.push(`problem statement has ${w} words, needs 30 to 200`);
  checkMarkdown(item.problem?.statement ?? [], 'problem.statement', out);
  if (!Array.isArray(item.problem?.examples) || !Array.isArray(item.problem?.constraints)) out.push('problem needs examples and constraints arrays (they may be empty)');

  if (item.kind === 'lesson') checkLessonSteps(item, out, { requireComplexity: item.workspace?.kind === 'code' });
  if (item.kind === 'drill' && item.lesson !== undefined) {
    const lesson = interviewModules.flatMap((m) => m.items).find((i) => i.slug === item.lesson);
    if (!lesson || lesson.kind !== 'lesson') out.push(`lesson "${item.lesson}" is not an interview lesson in the manifest`);
  }
  if (item.workspace) checkWorkspaceShape(item.workspace, out, { drill: item.kind === 'drill' });
  checkSelfCheck(item, out);

  eachString(item, '', (s, at) => {
    if (!s.trim() && !CODE_FIELDS.test(at)) out.push(`${at}: empty string`);
  });
  checkSourceCopy(source, out, { companies: true });
  return out;
}

/** The manifest itself: unique slugs, lessons before drills, and every file listed under its own kind. */
export function checkInterviewManifest(files: { lessons: string[]; drills: string[] }): string[] {
  const out: string[] = [];
  const seen = new Map<string, 'lesson' | 'drill'>();
  const modules = new Set<string>();
  for (const m of interviewModules) {
    if (modules.has(m.slug)) out.push(`duplicate module "${m.slug}"`);
    modules.add(m.slug);
    let drills = false;
    for (const i of m.items) {
      if (seen.has(i.slug)) out.push(`duplicate slug "${i.slug}"`);
      seen.set(i.slug, i.kind);
      if (i.kind === 'drill') drills = true;
      else if (drills) out.push(`${m.slug}: lesson "${i.slug}" comes after a drill; list lessons first`);
    }
  }
  for (const f of files.lessons) {
    const slug = f.replace(/\.ts$/, '');
    if (seen.get(slug) !== 'lesson') out.push(`lessons/${f} is not a lesson in the manifest`);
  }
  for (const f of files.drills) {
    const slug = f.replace(/\.ts$/, '');
    if (seen.get(slug) !== 'drill') out.push(`drills/${f} is not a drill in the manifest`);
  }
  return out;
}
