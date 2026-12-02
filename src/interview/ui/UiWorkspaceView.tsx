// The UI workspace (SPEC section 10.3): build a small interface in plain HTML, CSS and JS, watch a
// live preview, and run DOM tests in parts that add requirements. Layout follows the LeetCode
// sandbox (section 4.1) and works from a 390 px phone to the wide drill column.
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { LeetPose } from '../../content/schema';
import type { UiFiles, UiWorkspace } from '../../content/interview-schema';
import type { WorkspaceProps } from '../workspaceProps';
import { useStore } from '../../app/store';
import { Button3D } from '../../ui/Button3D';
import { Markdown } from '../../ui/Markdown';
import { Tabs, type TabItem } from '../../ui/Tabs';
import { ProblemCard } from '../../lesson/ProblemCard';
import { LeetBubble } from '../../mascot/LeetBubble';
import { runUiTests, type UiRunTest, type UiTestResult } from './runner';
import { UiTestList, type PartGroup } from './UiTestList';
import { UiConsole, type PreviewLine } from './UiConsole';
import { UiPreview } from './UiPreview';
import type { UiFileKey } from './UiEditor';

const UiEditor = lazy(() => import('./UiEditor'));

const DRAFT_DEBOUNCE_MS = 500;
const FILE_KEYS: UiFileKey[] = ['html', 'css', 'js'];
const FILE_LABEL: Record<UiFileKey, string> = { html: 'HTML', css: 'CSS', js: 'JS' };
/** Draft key for the furthest part opened, so a reload comes back to it. */
const PART_KEY = 'part';

type FileTab = UiFileKey | 'preview';
type OutputTab = 'tests' | 'console';
const FILE_PREFIX = 'ui-file';
const OUTPUT_PREFIX = 'ui-output';

let oopsShownThisSession = false;

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const testKey = (part: number, i: number) => `${part}:${i}`;

export default function UiWorkspaceView(props: WorkspaceProps<UiWorkspace>) {
  // Remount per item so local state always starts clean.
  return <UiWorkspaceInner key={props.storageKey} {...props} />;
}

function UiWorkspaceInner({ workspace: ws, storageKey, problem, onSolved }: WorkspaceProps<UiWorkspace>) {
  const setDraft = useStore((s) => s.setDraft);
  const clearDraft = useStore((s) => s.clearDraft);
  const solved = useStore((s) => Object.values(s.progress[storageKey]?.solved ?? {}).some(Boolean));
  const lastPart = ws.parts.length - 1;

  const [files, setFiles] = useState<UiFiles>(() => {
    const d = useStore.getState().drafts[storageKey] ?? {};
    return { html: d.html ?? ws.starter.html, css: d.css ?? ws.starter.css, js: d.js ?? ws.starter.js };
  });
  const [unlocked, setUnlocked] = useState(() => {
    const saved = Number(useStore.getState().drafts[storageKey]?.[PART_KEY]);
    return Number.isInteger(saved) ? Math.min(Math.max(saved, 0), lastPart) : 0;
  });
  const [part, setPart] = useState(unlocked);
  const [fileTab, setFileTab] = useState<FileTab>('html');
  const [outputTab, setOutputTab] = useState<OutputTab>('tests');
  const [results, setResults] = useState<Record<string, UiTestResult>>({});
  const [runId, setRunId] = useState(0);
  const [running, setRunning] = useState<null | { done: number; total: number }>(null);
  const [view, setView] = useState<'code' | 'solution'>('code');
  const [confirm, setConfirm] = useState<null | 'solution' | 'reset'>(null);
  const [showProblem, setShowProblem] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [bubble, setBubble] = useState<{ pose: LeetPose; says: string } | null>(null);
  const [nextUp, setNextUp] = useState<number | null>(null);
  const [previewLog, setPreviewLog] = useState<PreviewLine[]>([]);
  const [consoleCleared, setConsoleCleared] = useState(false);
  const solvedCalled = useRef(false);

  const viewingSolution = view === 'solution';
  const shownFiles = viewingSolution ? ws.solution : files;

  // ---------- drafts, debounced 500 ms per file ----------
  const timers = useRef<Partial<Record<UiFileKey, ReturnType<typeof setTimeout>>>>({});
  const pending = useRef<Partial<Record<UiFileKey, string>>>({});
  const flush = useCallback(
    (key: UiFileKey) => {
      clearTimeout(timers.current[key]);
      const value = pending.current[key];
      if (value !== undefined) setDraft(storageKey, key, value);
      delete pending.current[key];
    },
    [storageKey, setDraft],
  );
  useEffect(() => () => FILE_KEYS.forEach(flush), [flush]);

  const onEdit = (key: UiFileKey, value: string) => {
    setFiles((f) => ({ ...f, [key]: value }));
    pending.current[key] = value;
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(() => flush(key), DRAFT_DEBOUNCE_MS);
  };

  const unlock = (k: number) => {
    setUnlocked((u) => {
      const next = Math.max(u, Math.min(k, lastPart));
      if (next !== u) setDraft(storageKey, PART_KEY, String(next));
      return next;
    });
  };

  // ---------- tests ----------
  const testsUpTo = (k: number): UiRunTest[] =>
    ws.parts.slice(0, k + 1).flatMap((p, pi) => p.tests.map((t) => ({ name: t.name, code: t.code, part: pi })));

  const partPassed = (p: number, all: Record<string, UiTestResult>) =>
    ws.parts[p].tests.every((_, i) => all[testKey(p, i)]?.status === 'pass');

  const run = async () => {
    if (running || viewingSolution) return;
    const upTo = part;
    const tests = testsUpTo(upTo);
    const indexInPart = tests.map((t, i) => i - tests.findIndex((u) => u.part === t.part));
    setConfirm(null);
    setNextUp(null);
    setConsoleCleared(false);
    setBubble((b) => (b?.pose === 'hint' ? b : null));
    setRunId((n) => n + 1);
    setRunning({ done: 0, total: tests.length });
    const fresh: Record<string, UiTestResult> = {};
    tests.forEach((t, i) => (fresh[testKey(t.part, indexInPart[i])] = { ...t, status: 'pending', logs: '' }));
    setResults((r) => ({ ...r, ...fresh }));

    const final = { ...fresh };
    await runUiTests(files, ws, tests, (i, r) => {
      const key = testKey(r.part, indexInPart[i]);
      final[key] = r;
      setResults((all) => ({ ...all, [key]: r }));
      if (r.status !== 'running') setRunning({ done: i + 1, total: tests.length });
    });
    setRunning(null);

    const allPass = Array.from({ length: upTo + 1 }, (_, p) => partPassed(p, final)).every(Boolean);
    if (allPass && upTo === lastPart) {
      // The platform's WorkspaceView shows Leet's cheer when onSolved fires, so no bubble here.
      if (!solvedCalled.current) {
        solvedCalled.current = true;
        onSolved();
      }
    } else if (allPass) {
      unlock(upTo + 1);
      setNextUp(upTo + 1);
      setBubble({ pose: 'cheer', says: `Part ${upTo + 1} passes. The interviewer has a new requirement in part ${upTo + 2}.` });
    } else if (!oopsShownThisSession) {
      oopsShownThisSession = true;
      setBubble({ pose: 'oops', says: 'Not quite. Open a red test to see what it checked and what went wrong.' });
    }
  };

  // ---------- actions ----------
  const showHint = () => {
    const next = Math.min(hintsShown + 1, ws.hints.length);
    setHintsShown(next);
    setBubble({ pose: 'hint', says: ws.hints[next - 1] });
  };

  const reset = () => {
    FILE_KEYS.forEach((k) => {
      clearTimeout(timers.current[k]);
      delete pending.current[k];
      clearDraft(storageKey, k);
    });
    setFiles({ ...ws.starter });
    setResults({});
    setConfirm(null);
    setNextUp(null);
  };

  const goToPart = (k: number) => {
    setPart(k);
    setNextUp(null);
  };

  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      void run();
    }
  };

  // ---------- derived ----------
  const groups: PartGroup[] = ws.parts.slice(0, part + 1).map((p, pi) => ({
    title: p.title,
    index: pi,
    results: p.tests.map((t, i) => results[testKey(pi, i)] ?? { name: t.name, code: t.code, part: pi, status: 'pending', logs: '' }),
  }));
  const shown = groups.flatMap((g) => g.results);
  const passed = shown.filter((r) => r.status === 'pass').length;
  const ran = shown.some((r) => r.status !== 'pending');
  const testLogs = consoleCleared ? [] : shown;
  const previewLines = consoleCleared ? [] : previewLog;
  const printed = previewLines.length + testLogs.reduce((n, r) => n + (r.logs ? r.logs.split('\n').length : 0), 0);

  const fileTabs: TabItem<FileTab>[] = [...FILE_KEYS.map((k) => ({ id: k, label: FILE_LABEL[k] })), { id: 'preview' as const, label: 'Preview' }];
  const outputTabs: TabItem<OutputTab>[] = [
    { id: 'tests', label: 'Tests' },
    { id: 'console', label: 'Console', badge: printed > 0 ? { text: printed > 99 ? '99+' : String(printed), label: `${printed} ${printed === 1 ? 'line' : 'lines'} printed` } : undefined },
  ];
  const allHintsShown = hintsShown >= ws.hints.length;
  const current = ws.parts[part];
  const locked = part > unlocked;

  const onPreviewLog = useCallback((line: PreviewLine) => setPreviewLog((l) => [...l, line]), []);
  const onPreviewReload = useCallback(() => {
    setPreviewLog([]);
    setConsoleCleared(false);
  }, []);

  const editorFile: UiFileKey | null = fileTab === 'preview' ? null : fileTab;

  return (
    <div className="grid min-w-0 gap-4" data-testid="ui-workspace" onKeyDown={onRootKey}>
      {/* Top row: file tabs, Problem, Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<FileTab> tabs={fileTabs} value={fileTab} onChange={setFileTab} idPrefix={FILE_PREFIX} label="Files" className="flex-wrap" />
        <div className="flex gap-2">
          <Button3D variant="secondary" size="sm" type="button" aria-expanded={showProblem} aria-controls="ui-problem" onClick={() => setShowProblem((s) => !s)}>
            Problem
          </Button3D>
          <Button3D variant="ghost" size="sm" type="button" onClick={() => setConfirm('reset')} disabled={viewingSolution || !!running}>
            Reset
          </Button3D>
        </div>
      </div>

      {showProblem && (
        <div id="ui-problem">
          <ProblemCard problem={problem} />
        </div>
      )}

      {confirm && (
        <div className="pixel-corners flex flex-wrap items-center gap-3 border-2 border-amber bg-bg-1 p-3" role="alertdialog" aria-label="Confirm">
          <p className="min-w-0 flex-1 text-sm">
            {confirm === 'solution'
              ? 'Peek at the reference solution? Your own files stay exactly as they are.'
              : 'Replace your HTML, CSS and JS with the starter files? This cannot be undone.'}
          </p>
          <div className="flex gap-2">
            <Button3D
              variant={confirm === 'reset' ? 'secondary' : 'primary'}
              size="sm"
              type="button"
              onClick={() => {
                if (confirm === 'reset') reset();
                else {
                  setView('solution');
                  setConfirm(null);
                }
              }}
            >
              {confirm === 'solution' ? 'Show solution' : 'Reset files'}
            </Button3D>
            <Button3D variant="ghost" size="sm" type="button" onClick={() => setConfirm(null)}>
              Cancel
            </Button3D>
          </div>
        </div>
      )}

      {/* Editor or preview */}
      {viewingSolution && (
        <div className="pixel-corners flex flex-wrap items-center justify-between gap-2 border-2 border-line bg-bg-2 px-3 py-2">
          <p className="label text-xs">Reference solution (read only)</p>
          <Button3D variant="secondary" size="sm" type="button" onClick={() => setView('code')}>
            Back to my code
          </Button3D>
        </div>
      )}
      {editorFile && (
        <div
          id={`${FILE_PREFIX}-panel-${editorFile}`}
          role="tabpanel"
          aria-labelledby={`${FILE_PREFIX}-tab-${editorFile}`}
          className="pixel-corners min-w-0 border-2 border-line bg-bg-1"
        >
          <Suspense fallback={<EditorFallback code={shownFiles[editorFile]} />}>
            <UiEditor
              key={`${editorFile}-${view}`}
              file={editorFile}
              value={shownFiles[editorFile]}
              onChange={viewingSolution ? undefined : (v) => onEdit(editorFile, v)}
              onRun={() => void run()}
              readOnly={viewingSolution}
              describedBy="ui-editor-keys"
              label={viewingSolution ? `Reference ${FILE_LABEL[editorFile]}` : `Your ${FILE_LABEL[editorFile]}`}
            />
          </Suspense>
        </div>
      )}
      <div id={`${FILE_PREFIX}-panel-preview`} role="tabpanel" aria-labelledby={`${FILE_PREFIX}-tab-preview`} hidden={fileTab !== 'preview'}>
        <UiPreview files={shownFiles} setup={ws.setup} onLog={onPreviewLog} onReload={onPreviewReload} />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Button3D
          variant="primary"
          size="md"
          type="button"
          onClick={() => void run()}
          disabled={viewingSolution}
          aria-disabled={running ? true : undefined}
          aria-busy={!!running}
          data-testid="ui-run-button"
        >
          {running ? `Running ${Math.min(running.done + 1, running.total)} of ${running.total}` : 'Run tests'}
        </Button3D>
        <Button3D variant="secondary" size="md" type="button" onClick={() => !allHintsShown && showHint()} aria-disabled={allHintsShown || undefined}>
          {hintsShown === 0 ? 'Hint' : allHintsShown ? 'No more hints' : `Hint ${hintsShown + 1} of ${ws.hints.length}`}
        </Button3D>
        {!viewingSolution && (
          <Button3D variant="ghost" size="md" type="button" onClick={() => (solved ? setView('solution') : setConfirm('solution'))}>
            Show solution
          </Button3D>
        )}
        <span id="ui-editor-keys" className="hidden font-mono text-xs text-text-dim sm:inline">
          {isMac ? '⌘' : 'Ctrl'} + Enter runs. Esc then Tab leaves the editor.
        </span>
      </div>

      {bubble && (
        <div aria-live="polite" className="grid gap-2">
          <LeetBubble pose={bubble.pose} says={bubble.says} />
          {bubble.pose === 'hint' && hintsShown > 1 && (
            <ol className="grid gap-1 pl-4 text-xs text-text-dim">
              {ws.hints.slice(0, hintsShown - 1).map((h, i) => (
                <li key={i}>
                  Hint {i + 1}: <Markdown paragraphs={h} inline />
                </li>
              ))}
            </ol>
          )}
          {nextUp !== null && (
            <div>
              <Button3D variant="success" size="sm" type="button" onClick={() => goToPart(nextUp)}>
                Start part {nextUp + 1}
              </Button3D>
            </div>
          )}
        </div>
      )}

      {/* Parts and the current brief */}
      <section aria-label="Parts" className="pixel-corners grid min-w-0 gap-3 border-2 border-line bg-bg-1 p-3" data-testid="ui-parts">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="label text-xs" aria-live="polite">
            Part {part + 1} of {ws.parts.length}
          </p>
          {ws.parts.length > 1 && (
            <ol className="flex flex-wrap gap-1">
              {ws.parts.map((p, i) => {
                const isLocked = i > unlocked;
                const done = partPassed(i, results);
                const selected = i === part;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => goToPart(i)}
                      aria-current={selected ? 'step' : undefined}
                      aria-label={`Part ${i + 1}: ${p.title}${done ? ', passed' : isLocked ? ', locked' : ''}`}
                      className={`flex h-8 min-w-8 items-center justify-center gap-1 border-2 px-2 font-label text-xs max-lg:h-10 max-lg:min-w-10 ${
                        selected
                          ? 'border-cyan bg-bg-2 text-cyan'
                          : isLocked
                            ? 'border-line bg-bg-0 text-text-dim opacity-60'
                            : done
                              ? 'border-green bg-bg-1 text-green'
                              : 'border-line bg-bg-1 text-text hover:border-line-bright'
                      }`}
                    >
                      {i + 1}
                      {done && <span aria-hidden="true">✓</span>}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        <div className="min-w-0">
          <p className="font-display text-base text-text">{current.title}</p>
          {locked ? (
            <div className="mt-2 grid gap-2">
              <p className="text-sm text-text-dim">
                This part unlocks when part {unlocked + 1} passes. Its brief stays hidden until then, the way an interviewer only adds a requirement once the last one works.
              </p>
              <div>
                <Button3D variant="ghost" size="sm" type="button" onClick={() => unlock(part)}>
                  Open anyway
                </Button3D>
              </div>
            </div>
          ) : (
            <Markdown paragraphs={current.brief} className="mt-2 text-sm" />
          )}
        </div>
      </section>

      {/* Output: Tests and Console share one spot */}
      <div className="grid min-w-0 gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <Tabs<OutputTab> tabs={outputTabs} value={outputTab} onChange={setOutputTab} idPrefix={OUTPUT_PREFIX} label="Output" />
          <p className={`font-mono text-sm ${ran && passed === shown.length ? 'text-green' : ran ? 'text-text' : 'text-text-dim'}`} aria-live="polite" data-testid="ui-test-summary">
            {ran ? `${passed} / ${shown.length} passed` : `${shown.length} tests`}
          </p>
        </div>
        <section
          id={`${OUTPUT_PREFIX}-panel-tests`}
          role="tabpanel"
          aria-labelledby={`${OUTPUT_PREFIX}-tab-tests`}
          hidden={outputTab !== 'tests'}
          className="pixel-corners min-w-0 border-2 border-line bg-bg-1"
        >
          {locked ? (
            <p className="px-3 py-3 text-sm text-text-dim">Open this part to see its tests.</p>
          ) : (
            <UiTestList groups={groups} runId={runId} />
          )}
        </section>
        <section
          id={`${OUTPUT_PREFIX}-panel-console`}
          role="tabpanel"
          aria-labelledby={`${OUTPUT_PREFIX}-tab-console`}
          hidden={outputTab !== 'console'}
          className="pixel-corners min-w-0 border-2 border-line bg-bg-1"
        >
          <UiConsole preview={previewLines} tests={testLogs} onClear={() => setConsoleCleared(true)} />
        </section>
      </div>
    </div>
  );
}

/** Same footprint as the editor while its chunk loads. */
function EditorFallback({ code }: { code: string }) {
  return (
    <div aria-busy="true" aria-label="Loading the code editor" className="min-h-[240px] px-4 py-3">
      <pre className="font-mono text-sm leading-[1.6] whitespace-pre-wrap text-text-dim">{code}</pre>
    </div>
  );
}

