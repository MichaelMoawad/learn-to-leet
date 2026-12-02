// Script test worker for the code and testing workspaces. Sucrase is bundled in, so it is ready as
// soon as the module loads. One run at a time; the runner kills and respawns it on a stuck loop.
import { runScript } from './harness';
import type { FromScriptWorker, ToScriptWorker } from './protocol';

const post = (msg: FromScriptWorker) => (self as unknown as { postMessage(m: FromScriptWorker): void }).postMessage(msg);

// User code often leaves a rejected promise unhandled (a starter, a half-written attempt). It is not
// a test failure, so keep it out of the devtools console.
self.addEventListener('unhandledrejection', (e) => e.preventDefault());

self.onmessage = (ev: MessageEvent<ToScriptWorker>) => {
  const req = ev.data;
  runScript(req, post).catch((e: unknown) => {
    post({ type: 'crash', runId: req.runId, message: e instanceof Error ? e.message : String(e) });
  });
};

post({ type: 'ready' });
