// Browser side of the UI workspace (SPEC section 10.3). Every test runs in a fresh sandboxed iframe
// (allow-scripts, no same origin) built from srcdoc: the user's CSS and HTML, the kit with the fake
// clock installed, then setup, the user's JS and the test body. Results come back by postMessage.
import kitSource from './kit.js?raw';
import type { UiFiles, UiWorkspace } from '../../content/interview-schema';

/** The kit as a classic script body: the module's export line removed. */
const KIT_INLINE = kitSource.replace(/^export\s*\{[^}]*\};?\s*$/m, '').replace(/<\/(script)/gi, '<\\/$1');

export type UiTestStatus = 'pending' | 'running' | 'pass' | 'fail' | 'timeout';

export interface UiRunTest {
  name: string;
  code: string;
  part: number;
}

export interface UiTestResult extends UiRunTest {
  status: UiTestStatus;
  message?: string;
  logs: string;
  ms?: number;
}

interface FrameConfig {
  token: string;
  mode: 'test' | 'preview';
  setup?: string;
  js: string;
  test?: string;
  timeoutMs?: number;
  clock?: 'fake' | 'real';
}

export type FrameMessage =
  | { __ltl: string; type: 'console'; level: string; text: string }
  | { __ltl: string; type: 'ready' }
  | { __ltl: string; type: 'done'; ok: boolean; message?: string; logs: string; ms: number };

/** Sandbox flags. The preview may submit forms (a form round needs its submit event); test pages
 *  may not, so a missing preventDefault never navigates a test away (the kit fires submit itself). */
export const TEST_SANDBOX = 'allow-scripts';
export const PREVIEW_SANDBOX = 'allow-scripts allow-forms';

const safeJson = (v: unknown) =>
  JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export const newToken = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

/** The whole page for one test or for the preview. */
export function buildFrameDoc(files: UiFiles, config: FrameConfig): string {
  const css = files.css.replace(/<\/(style)/gi, '<\\/$1');
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<style>' + css + '</style>' +
    '<script>(function () {\n"use strict";\n' + KIT_INLINE +
    '\nvar start = bootFrame(window, ' + safeJson(config) + ');\n' +
    // Start once the body has parsed, whatever state the user's HTML leaves the parser in.
    'if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();\n' +
    '})();</script></head><body>' + files.html + '</body></html>'
  );
}

let host: HTMLDivElement | null = null;
function frameHost(): HTMLDivElement {
  if (host && host.isConnected) return host;
  host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.dataset.testid = 'ui-test-frames';
  // Rendered (so focus and layout work inside) but off screen and out of reach.
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1024px;height:768px;overflow:hidden;opacity:0;pointer-events:none;';
  document.body.appendChild(host);
  return host;
}

/** A page that freezes despite the loop guard, or never loads, fails after this much extra time. */
const WATCHDOG_EXTRA_MS = 3000;

export function runTestInFrame(files: UiFiles, ws: Pick<UiWorkspace, 'setup' | 'clock' | 'timeoutMs'>, test: UiRunTest): Promise<UiTestResult> {
  const token = newToken();
  const timeoutMs = ws.timeoutMs ?? 2000;
  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', TEST_SANDBOX);
  iframe.setAttribute('tabindex', '-1');
  iframe.title = 'Test page';
  iframe.style.cssText = 'width:1024px;height:768px;border:0;';
  const before = document.activeElement as HTMLElement | null;

  return new Promise<UiTestResult>((resolve) => {
    let settled = false;
    const finish = (r: Omit<UiTestResult, keyof UiRunTest>) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('message', onMessage);
      clearTimeout(watchdog);
      iframe.remove();
      // A focus() inside the test page can pull focus into the hidden frame; give it back.
      if (before && before !== document.activeElement && before.isConnected && document.activeElement?.tagName === 'IFRAME') {
        before.focus({ preventScroll: true });
      }
      resolve({ ...test, ...r });
    };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as FrameMessage;
      if (!data || data.__ltl !== token || data.type !== 'done') return;
      finish({ status: data.ok ? 'pass' : 'fail', message: data.message, logs: data.logs ?? '', ms: data.ms });
    };
    const watchdog = setTimeout(
      () => finish({ status: 'timeout', message: 'This test never finished: the page stopped responding. Look for a loop or a recursion that never ends.', logs: '', ms: timeoutMs }),
      timeoutMs + WATCHDOG_EXTRA_MS,
    );
    window.addEventListener('message', onMessage);
    iframe.srcdoc = buildFrameDoc(files, { token, mode: 'test', setup: ws.setup, js: files.js, test: test.code, timeoutMs, clock: ws.clock ?? 'fake' });
    frameHost().appendChild(iframe);
    // Browsers ignore focus() inside a frame that does not have focus, and keyboard tests depend on
    // it, so the test page takes focus while it runs; finish() hands it back.
    iframe.focus({ preventScroll: true });
  });
}

/** Runs tests one after another, reporting each as it starts and ends. */
export async function runUiTests(
  files: UiFiles,
  ws: Pick<UiWorkspace, 'setup' | 'clock' | 'timeoutMs'>,
  tests: UiRunTest[],
  onUpdate: (index: number, result: UiTestResult) => void,
): Promise<UiTestResult[]> {
  const out: UiTestResult[] = [];
  for (let i = 0; i < tests.length; i++) {
    onUpdate(i, { ...tests[i], status: 'running', logs: '' });
    const r = await runTestInFrame(files, ws, tests[i]);
    out.push(r);
    onUpdate(i, r);
  }
  return out;
}

/** srcdoc for the live preview: real timers, setup, then the user's JS. */
export function buildPreviewDoc(files: UiFiles, setup: string | undefined, token: string): string {
  return buildFrameDoc(files, { token, mode: 'preview', setup, js: files.js, clock: 'real' });
}
