// checkCodeWorkspace (SPEC 10.2, 10.3): the definition of done for code and testing workspaces.
// Runs in Node (check-content runs with tsx) through the same harness as the worker, so no DOM.
import type { CodeWorkspace, Part, ScriptTest, TestingWorkspace } from '../../content/interview-schema';
import { RESERVED_NAMES, runScript } from './harness';
import { DEFAULT_SCRIPT_TIMEOUT_MS, type ScriptRunRequest } from './protocol';
import { applyMessage, initialState, isFailure, testingRows, type ScriptRunState } from './results';

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const IDENT = /^[A-Za-z_$][\w$]*$/;

/** Run one request to the end and return the final state. */
export async function runToEnd(req: ScriptRunRequest): Promise<ScriptRunState> {
  let state = initialState(req);
  await runScript(req, (m) => {
    state = applyMessage(state, m);
  });
  return state;
}

const describeUnit = (state: ScriptRunState, i: number) => {
  const u = state.units[i];
  return `"${state.names[i % Math.max(state.names.length, 1)]}": ${u.error?.message ?? u.status}`;
};

function checkShared(ws: CodeWorkspace | TestingWorkspace, problems: string[]) {
  if (ws.hints.length < 2 || ws.hints.length > 3) problems.push(`hints: ${ws.hints.length}, expected 2 or 3`);
  ws.hints.forEach((h, i) => !h.trim() && problems.push(`hints[${i}] is empty`));
  if (ws.timeoutMs !== undefined && (!Number.isFinite(ws.timeoutMs) || ws.timeoutMs < 100 || ws.timeoutMs > 10000)) {
    problems.push(`timeoutMs ${ws.timeoutMs} should be between 100 and 10000`);
  }
  if (!ws.starter.trim()) problems.push('starter is empty');
  if (!ws.solution.trim()) problems.push('solution is empty');
}

function checkParts(parts: Part<ScriptTest>[], problems: string[]) {
  if (parts.length < 1 || parts.length > 4) problems.push(`parts: ${parts.length}, expected 1 to 4`);
  const seen = new Set<string>();
  parts.forEach((p, k) => {
    const where = `part ${k + 1}`;
    if (!p.title.trim()) problems.push(`${where}: title is empty`);
    if (words(p.title) > 6) problems.push(`${where}: title has ${words(p.title)} words, max 6`);
    const briefWords = p.brief.reduce((n, b) => n + words(b), 0);
    if (briefWords < 15 || briefWords > 90) problems.push(`${where}: brief has ${briefWords} words, expected 15 to 90`);
    if (p.tests.length < 2 || p.tests.length > 8) problems.push(`${where}: ${p.tests.length} tests, expected 2 to 8`);
    for (const t of p.tests) {
      if (!t.name.trim()) problems.push(`${where}: a test has no name`);
      else if (seen.has(t.name)) problems.push(`${where}: duplicate test name "${t.name}"`);
      seen.add(t.name);
      if (!t.code.trim()) problems.push(`${where}: test "${t.name}" has no code`);
    }
  });
}

async function checkCode(ws: CodeWorkspace, problems: string[]) {
  checkParts(ws.parts, problems);
  const before = problems.length;
  if (ws.exports.length === 0) problems.push('exports is empty');
  for (const n of ws.exports) if (!IDENT.test(n) || RESERVED_NAMES.has(n)) problems.push(`export "${n}" is not a usable name`);
  if (new Set(ws.exports).size !== ws.exports.length) problems.push('exports has duplicates');
  if (problems.length > before || ws.parts.length === 0) return;

  const base = { mode: 'code' as const, type: 'run' as const, exports: ws.exports, clock: ws.clock ?? 'fake', timeoutMs: ws.timeoutMs ?? DEFAULT_SCRIPT_TIMEOUT_MS };
  const all = ws.parts.flatMap((p) => p.tests);

  const solution = await runToEnd({ ...base, runId: 1, code: ws.solution, tests: all });
  if (solution.compileError) problems.push(`solution does not run: ${solution.compileError.message}`);
  else solution.units.forEach((u, i) => u.status !== 'pass' && problems.push(`solution fails ${describeUnit(solution, i)}`));

  const starter = await runToEnd({ ...base, runId: 2, code: ws.starter, tests: ws.parts[0].tests });
  if (starter.compileError) problems.push(`starter does not run: ${starter.compileError.message}`);
  else if (!starter.units.some((u) => isFailure(u.status))) problems.push('starter passes every test in part 1; it should fail at least one');
}

async function checkTesting(ws: TestingWorkspace, problems: string[]) {
  if (!IDENT.test(ws.subject) || RESERVED_NAMES.has(ws.subject)) return void problems.push(`subject "${ws.subject}" is not a usable name`);
  if (ws.mutants.length < 3 || ws.mutants.length > 6) problems.push(`mutants: ${ws.mutants.length}, expected 3 to 6`);
  const names = new Set<string>();
  for (const m of ws.mutants) {
    if (!m.name.trim()) problems.push('a mutant has no name');
    if (names.has(m.name)) problems.push(`duplicate mutant name "${m.name}"`);
    names.add(m.name);
    if (m.code.trim() === ws.correct.trim()) problems.push(`mutant "${m.name}" is identical to correct`);
  }

  const versions = [{ name: 'correct', code: ws.correct }, ...ws.mutants];
  const base = { mode: 'testing' as const, type: 'run' as const, subject: ws.subject, versions, clock: ws.clock ?? 'fake', timeoutMs: ws.timeoutMs ?? DEFAULT_SCRIPT_TIMEOUT_MS };
  const mutantNames = ws.mutants.map((m) => m.name);

  const solution = await runToEnd({ ...base, runId: 1, code: ws.solution });
  if (solution.compileError) problems.push(`solution does not run: ${solution.compileError.message}`);
  else {
    const [correct, ...mutants] = testingRows(solution, mutantNames);
    if (correct.status !== 'pass') {
      const failing = correct.tests.filter((t) => t.status !== 'pass').map((t) => `"${t.name}": ${t.error?.message ?? t.status}`);
      problems.push(`solution fails on correct: ${failing.join('; ')}`);
    }
    mutants.forEach((row) => row.status !== 'pass' && problems.push(`solution does not catch mutant "${row.name.replace(/^catches: /, '')}"`));
  }

  const starter = await runToEnd({ ...base, runId: 2, code: ws.starter });
  if (starter.compileError) problems.push(`starter does not run: ${starter.compileError.message}`);
  else {
    const [correct, ...mutants] = testingRows(starter, mutantNames);
    if (correct.status !== 'pass') problems.push('starter fails on the correct version');
    mutants.forEach((row) => row.status === 'pass' && problems.push(`starter already catches mutant "${row.name.replace(/^catches: /, '')}"`));
  }
}

/** Problems found in a code or testing workspace, empty when fine. */
export async function checkCodeWorkspace(ws: CodeWorkspace | TestingWorkspace): Promise<string[]> {
  const problems: string[] = [];
  checkShared(ws, problems);
  if (ws.kind === 'code') await checkCode(ws, problems);
  else await checkTesting(ws, problems);
  return problems;
}
