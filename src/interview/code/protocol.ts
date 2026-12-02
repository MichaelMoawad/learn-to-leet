// Messages between the script runner (main thread) and script.worker.ts, for the code and testing
// workspaces (SPEC 10.3). The harness in harness.ts speaks this protocol in the worker and in Node.
import type { ErrorInfo } from '../../sandbox/protocol';

export type { ErrorInfo } from '../../sandbox/protocol';

export type ClockMode = 'fake' | 'real';

export const DEFAULT_SCRIPT_TIMEOUT_MS = 2000;

/** Code workspace: the user's module, judged by the content's script tests. */
export interface CodeRunRequest {
  type: 'run';
  mode: 'code';
  runId: number;
  code: string;
  exports: string[];
  tests: { name: string; code: string }[];
  clock: ClockMode;
  timeoutMs: number;
}

/**
 * Testing workspace: the user's test file, run once against every version of the subject.
 * `versions[0]` is the correct one, the rest are mutants. Units are numbered
 * `version * tests + test`, in that order.
 */
export interface TestingRunRequest {
  type: 'run';
  mode: 'testing';
  runId: number;
  code: string;
  subject: string;
  versions: { name: string; code: string }[];
  clock: ClockMode;
  timeoutMs: number;
}

export type ScriptRunRequest = CodeRunRequest | TestingRunRequest;
export type ToScriptWorker = ScriptRunRequest;

export type CompileWhere = 'code' | 'tests' | 'subject';

export type FromScriptWorker =
  | { type: 'ready' }
  | { type: 'crash'; runId: number; message: string }
  | { type: 'compile-error'; runId: number; message: string; line?: number; where: CompileWhere }
  /** Testing mode only: the user's test names, sent once the file has been read. */
  | { type: 'plan'; runId: number; names: string[] }
  | { type: 'test-start'; runId: number; index: number }
  | { type: 'test-end'; runId: number; index: number; ok: boolean; error?: ErrorInfo; stdout: string; ms: number; timedOut?: boolean }
  | { type: 'done'; runId: number };

export type ScriptEmit = (msg: FromScriptWorker) => void;
