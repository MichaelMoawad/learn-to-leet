// checkUiWorkspace (SPEC section 10.2 and 10.3), run by check-content in Node under tsx. Each test
// gets a fresh happy-dom window driven by the same kit the browser runner inlines into its iframe,
// so a test that passes here passes in the workspace.
import vm from 'node:vm';
import { Window } from 'happy-dom';
import type { UiFiles, UiWorkspace } from '../../content/interview-schema';
import { preparePage } from './kit.js';

export interface UiTestOutcome {
  name: string;
  /** Index of the part the test belongs to. */
  part: number;
  ok: boolean;
  message?: string;
  logs: string;
  ms: number;
}

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Runs one test against `files` in a fresh window. */
export async function runUiTestNode(
  files: UiFiles,
  ws: Pick<UiWorkspace, 'setup' | 'clock' | 'timeoutMs'>,
  test: { code: string },
): Promise<Omit<UiTestOutcome, 'name' | 'part'>> {
  const win = new Window({
    url: 'http://localhost/',
    width: 1024,
    height: 768,
    settings: {
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableIframePageLoading: true,
      handleDisabledFileLoadingAsSuccess: true,
      navigation: { disableMainFrameNavigation: true, disableChildFrameNavigation: true, disableChildPageNavigation: true },
    },
  });
  try {
    const doc = win.document;
    const style = doc.createElement('style');
    style.textContent = files.css;
    doc.head.appendChild(style);
    doc.body.innerHTML = files.html;
    const context = win as unknown as vm.Context;
    const page = preparePage(win, {
      clock: ws.clock ?? 'fake',
      macrotask: (fn: () => void) => setImmediate(fn),
      evaluate: (code: string, filename: string) => {
        vm.runInContext(code, context, { filename });
      },
      nativeFormSubmit: true,
    });
    const loadError = page.load(ws.setup, files.js);
    if (loadError) return { ok: false, message: loadError, logs: page.logs.join('\n'), ms: 0 };
    const r = await page.test(test.code, ws.timeoutMs ?? 2000);
    return { ok: r.ok, message: r.message, logs: page.logs.join('\n'), ms: r.ms };
  } finally {
    await win.happyDOM.abort();
    win.close();
  }
}

/** Every test of every part (or of parts 0..upTo), in order. */
export async function runUiWorkspaceNode(files: UiFiles, ws: UiWorkspace, upTo = ws.parts.length - 1): Promise<UiTestOutcome[]> {
  const out: UiTestOutcome[] = [];
  for (let p = 0; p <= upTo; p++) {
    for (const t of ws.parts[p].tests) {
      const r = await runUiTestNode(files, ws, t);
      out.push({ name: t.name, part: p, ...r });
    }
  }
  return out;
}

/** Problems with a UI workspace, empty when it is fine. */
export async function checkUiWorkspace(ws: UiWorkspace): Promise<string[]> {
  const problems: string[] = [];

  // Shape limits from interview-schema.ts.
  if (ws.parts.length < 1 || ws.parts.length > 4) problems.push(`has ${ws.parts.length} parts; 1 to 4 allowed`);
  if (ws.hints.length < 2 || ws.hints.length > 3) problems.push(`has ${ws.hints.length} hints; 2 or 3 allowed`);
  const names = new Set<string>();
  ws.parts.forEach((part, i) => {
    const label = `part ${i + 1}`;
    if (wordCount(part.title) > 6) problems.push(`${label} title "${part.title}" is over 6 words`);
    const briefWords = part.brief.reduce((n, p) => n + wordCount(p), 0);
    if (briefWords < 15 || briefWords > 90) problems.push(`${label} brief is ${briefWords} words; 15 to 90 allowed`);
    if (part.tests.length < 2 || part.tests.length > 8) problems.push(`${label} has ${part.tests.length} tests; 2 to 8 allowed`);
    for (const t of part.tests) {
      if (names.has(t.name)) problems.push(`test name "${t.name}" is used twice`);
      names.add(t.name);
      if (t.name !== t.name.toLowerCase()) problems.push(`test name "${t.name}" should be lowercase`);
      if (!t.code.trim()) problems.push(`test "${t.name}" has no code`);
    }
  });
  for (const [what, files] of [['starter', ws.starter], ['solution', ws.solution]] as const) {
    for (const key of ['html', 'css', 'js'] as const) {
      if (typeof files[key] !== 'string') problems.push(`${what}.${key} is missing`);
    }
  }
  if (problems.length) return problems;

  // The solution passes every test of every part.
  for (const r of await runUiWorkspaceNode(ws.solution, ws)) {
    if (!r.ok) problems.push(`solution fails "${r.name}" (part ${r.part + 1}): ${r.message}`);
  }
  // The starter fails at least one test in part 1.
  const starter = await runUiWorkspaceNode(ws.starter, ws, 0);
  if (starter.every((r) => r.ok)) problems.push('starter passes every test in part 1; it should fail at least one');

  return problems;
}
