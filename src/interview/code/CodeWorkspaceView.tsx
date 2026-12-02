// The code and testing workspaces (SPEC 10.3), in the LeetCode sandbox's look: Problem and Reset
// up top, the editor, Run (Cmd/Ctrl + Enter), Hint and Show solution, then Tests / Console.
//
// Code: a stepper over the parts. Part k + 1 opens once part k passes ("Open anyway" opens it
// early). Run checks the current part and every earlier one, grouped by part.
// Testing: the user writes tests; a read-only "Code under test" tab shows the correct version, and
// the rows say whether the tests pass on it and catch each buggy version.
import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { LeetPose } from '../../content/schema';
import type { CodeWorkspace, TestingWorkspace } from '../../content/interview-schema';
import { useStore } from '../../app/store';
import { Button3D } from '../../ui/Button3D';
import { Markdown } from '../../ui/Markdown';
import { Panel } from '../../ui/Panel';
import { Tabs, type TabItem } from '../../ui/Tabs';
import { ProblemCard } from '../../lesson/ProblemCard';
import { LeetBubble } from '../../mascot/LeetBubble';
import { Console } from '../../sandbox/Console';
import { TestSummary, PixelIcon } from '../../sandbox/TestList';
import { badgeText, consoleEntries, printedLineCount } from '../../sandbox/consoleLog';
import type { TestResult } from '../../sandbox/protocol';
import type { WorkspaceProps } from '../workspaceProps';
import { DEFAULT_SCRIPT_TIMEOUT_MS } from './protocol';
import { testingRows, type ScriptRunState, type UnitResult } from './results';
import { getScriptRunner } from './runner';
import { CodeTestRow, PartHeading, TestingResultRow, type CodeRow } from './ScriptResults';

const Editor = lazy(() => import('../../sandbox/Editor'));

const DRAFT_DEBOUNCE_MS = 500;

/** What the testing subject is, for the brief: "class" when the correct version declares one. */
function subjectKind(ws: TestingWorkspace): 'class' | 'function' {
  return new RegExp(`\\bclass\\s+${ws.subject}\\b`).test(ws.correct) ? 'class' : 'function';
}
const CODE_KEY = 'ts';
const PART_KEY = 'part';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

// The first failing run in a visit gets Leet's nudge, as in the LeetCode sandbox.
let oopsShownThisSession = false;

type OutputTab = 'tests' | 'console';
type FileTab = 'mine' | 'subject';
type Bubble = { pose: LeetPose; says: string };

const unitKey = (part: number, test: number) => `${part}:${test}`;
const asTestResult = (name: string, status: TestResult['status'], stdout: string, error?: TestResult['error']): TestResult => ({ name, status, stdout, error, expected: null });

export default function CodeWorkspaceView(props: WorkspaceProps<CodeWorkspace | TestingWorkspace>) {
  return <CodeWorkspaceInner key={props.storageKey} {...props} />;
}

function CodeWorkspaceInner({ workspace: ws, storageKey, problem, onSolved }: WorkspaceProps<CodeWorkspace | TestingWorkspace>) {
  const uid = useId().replace(/:/g, '');
  const isCode = ws.kind === 'code';
  const parts = useMemo(() => (ws.kind === 'code' ? ws.parts : []), [ws]);
  const lastPart = Math.max(parts.length - 1, 0);

  const setDraft = useStore((s) => s.setDraft);
  const clearDraft = useStore((s) => s.clearDraft);
  const solved = useStore((s) => !!s.progress[storageKey]?.solved?.done);

  const [code, setCode] = useState(() => useStore.getState().drafts[storageKey]?.[CODE_KEY] ?? ws.starter);
  const [current, setCurrent] = useState(() => {
    const saved = Number(useStore.getState().drafts[storageKey]?.[PART_KEY]);
    return Number.isInteger(saved) && saved >= 0 ? Math.min(saved, lastPart) : 0;
  });
  // Highest part the user may open without asking. Parts up to the remembered one stay open.
  const [maxOpen, setMaxOpen] = useState(() => (useStore.getState().progress[storageKey]?.solved?.done ? lastPart : current));
  const [passedParts, setPassedParts] = useState<boolean[]>(() => parts.map(() => false));
  const [results, setResults] = useState<Record<string, UnitResult>>({});
  const [runState, setRunState] = useState<ScriptRunState | null>(null);
  const [running, setRunning] = useState(false);
  const [askOpen, setAskOpen] = useState<number | null>(null);
  const [view, setView] = useState<'code' | 'solution'>('code');
  const [confirm, setConfirm] = useState<null | 'solution' | 'reset'>(null);
  const [showProblem, setShowProblem] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [nextUp, setNextUp] = useState<number | null>(null);
  const [outputTab, setOutputTab] = useState<OutputTab>('tests');
  const [fileTab, setFileTab] = useState<FileTab>('mine');
  const [consoleCleared, setConsoleCleared] = useState(false);
  const solvedReported = useRef(false);

  // ---------- drafts: code debounced 500 ms, current part saved when it changes ----------
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pendingCode = useRef<string | undefined>(undefined);
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (pendingCode.current !== undefined) setDraft(storageKey, CODE_KEY, pendingCode.current);
    pendingCode.current = undefined;
  }, [setDraft, storageKey]);
  useEffect(() => flush, [flush]);

  const onChange = (value: string) => {
    setCode(value);
    pendingCode.current = value;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, DRAFT_DEBOUNCE_MS);
  };

  const goToPart = (k: number) => {
    setCurrent(k);
    setAskOpen(null);
    setNextUp(null);
    setMaxOpen((m) => Math.max(m, k));
    if (isCode) setDraft(storageKey, PART_KEY, String(k));
  };

  const isOpen = (k: number) => k <= maxOpen || passedParts[k - 1] === true;

  // ---------- run ----------
  const timeoutMs = ws.timeoutMs ?? DEFAULT_SCRIPT_TIMEOUT_MS;
  const clock = ws.clock ?? 'fake';
  const mutantNames = useMemo(() => (ws.kind === 'testing' ? ws.mutants.map((m) => m.name) : []), [ws]);

  const run = async () => {
    if (running || view === 'solution') return;
    setRunning(true);
    setConfirm(null);
    setNextUp(null);
    setConsoleCleared(false);
    setBubble((b) => (b?.pose === 'hint' ? b : null));
    const runner = getScriptRunner();
    try {
      if (ws.kind === 'code') {
        const upTo = current;
        const index: [number, number][] = [];
        const tests = ws.parts.slice(0, upTo + 1).flatMap((p, k) =>
          p.tests.map((t, i) => {
            index.push([k, i]);
            return { name: t.name, code: t.code };
          }),
        );
        const apply = (s: ScriptRunState) => {
          setRunState(s);
          setResults((prev) => {
            const next = { ...prev };
            s.units.forEach((u, i) => (next[unitKey(...index[i])] = u));
            return next;
          });
        };
        const final = await runner.run({ mode: 'code', code, exports: ws.exports, tests, clock, timeoutMs }, apply);
        apply(final);
        const passed = ws.parts.map((_, k) => {
          if (k > upTo || final.compileError) return false;
          return index.every(([p], i) => p !== k || final.units[i].status === 'pass');
        });
        setPassedParts((prev) => prev.map((was, k) => (k <= upTo ? passed[k] : was)));
        const allPass = !final.compileError && final.units.every((u) => u.status === 'pass');
        if (allPass && upTo === lastPart) {
          if (!solvedReported.current) {
            solvedReported.current = true;
            onSolved();
          }
        } else if (allPass) {
          setMaxOpen((m) => Math.max(m, upTo + 1));
          setNextUp(upTo + 1);
        } else nudge(final);
      } else {
        const versions = [{ name: 'correct', code: ws.correct }, ...ws.mutants];
        const final = await runner.run({ mode: 'testing', code, subject: ws.subject, versions, clock, timeoutMs }, setRunState);
        setRunState(final);
        const rows = testingRows(final, mutantNames);
        if (!final.compileError && rows.every((r) => r.status === 'pass')) {
          if (!solvedReported.current) {
            solvedReported.current = true;
            onSolved();
          }
        } else nudge(final);
      }
    } catch {
      setBubble({ pose: 'oops', says: 'The test runner could not start. Reload the page and try again.' });
    } finally {
      setRunning(false);
    }
  };

  const nudge = (s: ScriptRunState) => {
    if (oopsShownThisSession) return;
    oopsShownThisSession = true;
    let says = isCode ? 'Not quite. Open a red test to read its code and what went wrong.' : 'Not there yet. Open a red row to see which of your tests ran and what they found.';
    if (s.compileError) says = 'That did not run yet. Check the error I flagged and try again.';
    else if (s.units.some((u) => u.status === 'timeout')) says = 'Something never finished. Look for a promise that never settles or a loop that never ends.';
    setBubble({ pose: 'oops', says });
  };

  // ---------- actions ----------
  const showHint = () => {
    const next = Math.min(hintsShown + 1, ws.hints.length);
    setHintsShown(next);
    setBubble({ pose: 'hint', says: ws.hints[next - 1] });
  };
  const allHintsShown = hintsShown >= ws.hints.length;

  const reset = () => {
    clearTimeout(timer.current);
    pendingCode.current = undefined;
    clearDraft(storageKey, CODE_KEY);
    setCode(ws.starter);
    setResults({});
    setRunState(null);
    setConfirm(null);
    setNextUp(null);
  };

  const warmOnFocus = () => void getScriptRunner().warm().catch(() => {});
  const viewingSolution = view === 'solution';
  const showingSubject = !isCode && fileTab === 'subject' && !viewingSolution;

  // ---------- derived output ----------
  const visibleParts = parts.slice(0, current + 1);
  const codeRows: CodeRow[][] = visibleParts.map((p, k) =>
    p.tests.map((t, i) => {
      const u = results[unitKey(k, i)];
      return { name: t.name, code: t.code, status: u?.status ?? 'pending', error: u?.error, stdout: u?.stdout ?? '', ms: u?.ms };
    }),
  );
  const rows = useMemo(() => (isCode ? [] : testingRows(runState, mutantNames)), [isCode, runState, mutantNames]);
  const flatResults: TestResult[] = isCode
    ? codeRows.flat().map((r) => asTestResult(r.name, r.status, r.stdout, r.error))
    : rows.map((r) => asTestResult(r.name, r.status, r.stdout));
  const compileError = runState?.compileError;

  const entries = useMemo(() => (consoleCleared ? [] : consoleEntries(flatResults)), [consoleCleared, flatResults]);
  const printed = consoleCleared ? 0 : printedLineCount(flatResults);
  const outputPrefix = `script-output-${uid}`;
  const outputTabs: TabItem<OutputTab>[] = [
    { id: 'tests', label: 'Tests' },
    { id: 'console', label: 'Console', badge: printed > 0 ? { text: badgeText(printed), label: `${printed} ${printed === 1 ? 'line' : 'lines'} printed` } : undefined },
  ];
  const filePrefix = `script-file-${uid}`;
  const fileTabs: TabItem<FileTab>[] = [
    { id: 'mine', label: 'Your tests' },
    { id: 'subject', label: 'Code under test' },
  ];

  const part = isCode ? parts[current] : undefined;
  const editorId = `script-editor-${uid}`;
  const keysId = `script-keys-${uid}`;

  const editorValue = viewingSolution ? ws.solution : showingSubject ? (ws as TestingWorkspace).correct : code;
  const editorLabel = viewingSolution ? 'Reference solution' : showingSubject ? 'Code under test (read only)' : isCode ? 'Your JS / TS code' : 'Your tests';

  return (
    <div className="grid min-w-0 gap-4" data-testid="code-workspace" data-kind={ws.kind}>
      {/* Top row: parts or the testing label, Problem, Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isCode && parts.length > 1 ? (
          <PartStepper parts={parts.map((p) => p.title)} current={current} passed={passedParts} isOpen={isOpen} onPick={(k) => (isOpen(k) ? goToPart(k) : setAskOpen(k))} />
        ) : (
          <p className="label text-xs">{isCode ? 'JS / TS' : 'Write the tests'}</p>
        )}
        <div className="flex gap-2">
          <Button3D variant="secondary" size="sm" type="button" aria-expanded={showProblem} aria-controls={`script-problem-${uid}`} onClick={() => setShowProblem((s) => !s)}>
            Problem
          </Button3D>
          <Button3D variant="ghost" size="sm" type="button" onClick={() => setConfirm('reset')} disabled={viewingSolution || running}>
            Reset
          </Button3D>
        </div>
      </div>

      {showProblem && (
        <div id={`script-problem-${uid}`}>
          <ProblemCard problem={problem} />
        </div>
      )}

      {askOpen !== null && (
        <div className="pixel-corners flex flex-wrap items-center gap-3 border-2 border-amber bg-bg-1 p-3" role="alertdialog" aria-label="Open a locked part" data-testid="part-locked">
          <p className="min-w-0 flex-1 text-sm">
            Part {askOpen + 1} opens once part {askOpen} passes. In an interview you would finish part {askOpen} first, but you can read ahead.
          </p>
          <div className="flex gap-2">
            <Button3D variant="primary" size="sm" type="button" onClick={() => goToPart(askOpen)}>
              Open anyway
            </Button3D>
            <Button3D variant="ghost" size="sm" type="button" onClick={() => setAskOpen(null)}>
              Cancel
            </Button3D>
          </div>
        </div>
      )}

      {confirm && (
        <div className="pixel-corners flex flex-wrap items-center gap-3 border-2 border-amber bg-bg-1 p-3" role="alertdialog" aria-label="Confirm">
          <p className="min-w-0 flex-1 text-sm">
            {confirm === 'solution'
              ? `Peek at the reference ${isCode ? 'solution' : 'tests'}? Your own ${isCode ? 'code' : 'tests'} stay exactly as they are.`
              : `Replace your ${isCode ? 'code' : 'tests'} with the starter? This cannot be undone.`}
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
              {confirm === 'solution' ? 'Show solution' : 'Reset code'}
            </Button3D>
            <Button3D variant="ghost" size="sm" type="button" onClick={() => setConfirm(null)}>
              Cancel
            </Button3D>
          </div>
        </div>
      )}

      {/* The brief: the current part's requirement, or what the testing round asks for */}
      <Panel as="section" aria-label={isCode ? `Part ${current + 1} brief` : 'Brief'} className="p-3 sm:p-4" data-testid="part-brief">
        {part ? (
          <>
            <p className="label text-[10px]">{current === 0 ? 'The brief' : 'Follow-up'}</p>
            <h2 className="mt-1 font-display text-base">{part.title}</h2>
            <Markdown paragraphs={part.brief} className="mt-2 text-sm" />
            {current > 0 && <p className="mt-2 text-xs text-text-dim">Run also checks {current === 1 ? 'part 1' : `parts 1 to ${current}`}, so earlier behaviour has to keep working.</p>}
          </>
        ) : (
          <p className="text-sm">
            Write tests that pass on the correct version and fail on each of the {mutantNames.length} buggy ones. Your tests see the {subjectKind(ws as TestingWorkspace)} as <code className="font-mono text-cyan">{(ws as TestingWorkspace).subject}</code>.
          </p>
        )}
      </Panel>

      {/* Editor (testing: Your tests / Code under test) */}
      <div className="grid min-w-0 gap-2">
        {!isCode && !viewingSolution && <Tabs<FileTab> tabs={fileTabs} value={fileTab} onChange={setFileTab} idPrefix={filePrefix} label="File" />}
        <div
          id={!isCode && !viewingSolution ? `${filePrefix}-panel-${fileTab}` : editorId}
          role={!isCode && !viewingSolution ? 'tabpanel' : undefined}
          aria-labelledby={!isCode && !viewingSolution ? `${filePrefix}-tab-${fileTab}` : undefined}
          className="pixel-corners min-w-0 border-2 border-line bg-bg-1"
          onFocus={warmOnFocus}
        >
          {viewingSolution && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-line bg-bg-2 px-3 py-2">
              <p className="label text-xs">Reference {isCode ? 'solution' : 'tests'} (read only)</p>
              <Button3D variant="secondary" size="sm" type="button" onClick={() => setView('code')}>
                Back to my {isCode ? 'code' : 'tests'}
              </Button3D>
            </div>
          )}
          {showingSubject && (
            <p className="border-b-2 border-line bg-bg-2 px-3 py-2 text-xs text-text-dim">The correct version, read only. The buggy versions differ in small ways you have to find with tests.</p>
          )}
          <Suspense fallback={<EditorFallback code={editorValue} />}>
            <Editor
              key={`${view}-${showingSubject ? 'subject' : 'mine'}`}
              language="typescript"
              value={editorValue}
              onChange={viewingSolution || showingSubject ? undefined : onChange}
              onRun={() => void run()}
              readOnly={viewingSolution || showingSubject}
              describedBy={keysId}
              label={editorLabel}
            />
          </Suspense>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Button3D
          variant="primary"
          size="md"
          type="button"
          onClick={() => void run()}
          disabled={viewingSolution}
          aria-disabled={running || undefined}
          aria-busy={running}
          data-testid="run-button"
        >
          {running ? 'Running' : 'Run'}
        </Button3D>
        <Button3D variant="secondary" size="md" type="button" onClick={() => !allHintsShown && showHint()} aria-disabled={allHintsShown || undefined}>
          {hintsShown === 0 ? 'Hint' : allHintsShown ? 'No more hints' : `Hint ${hintsShown + 1} of ${ws.hints.length}`}
        </Button3D>
        {!viewingSolution && (
          <Button3D variant="ghost" size="md" type="button" onClick={() => (solved ? setView('solution') : setConfirm('solution'))}>
            Show solution
          </Button3D>
        )}
        <span id={keysId} className="hidden font-mono text-xs text-text-dim sm:inline">
          {isMac ? '⌘' : 'Ctrl'} + Enter runs. Esc then Tab leaves the editor.
        </span>
      </div>

      {nextUp !== null && parts[nextUp] && (
        <div className="pixel-corners flex flex-wrap items-center gap-3 border-2 border-green bg-bg-1 p-3" role="status" data-testid="part-passed">
          <p className="min-w-0 flex-1 text-sm">
            <span className="text-green">Part {nextUp} passes.</span> The interviewer has a follow-up: {parts[nextUp].title.toLowerCase()}.
          </p>
          <Button3D variant="success" size="sm" type="button" onClick={() => goToPart(nextUp)}>
            Start part {nextUp + 1}
          </Button3D>
        </div>
      )}

      {bubble && (
        <div aria-live="polite">
          <LeetBubble pose={bubble.pose} says={bubble.says} />
          {bubble.pose === 'hint' && hintsShown > 1 && (
            <ol className="mt-2 grid gap-1 pl-4 text-xs text-text-dim">
              {ws.hints.slice(0, hintsShown - 1).map((h, i) => (
                <li key={i}>
                  Hint {i + 1}: <Markdown paragraphs={h} inline />
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {compileError && (
        <div className="pixel-corners border-2 border-red bg-bg-1 p-3" role="alert" data-testid="compile-error">
          <p className="font-label text-xs tracking-[0.12em] text-red uppercase">
            {compileError.where === 'subject' ? 'The code under test could not load' : isCode ? 'JS / TS could not run this' : 'Your tests could not run'}
          </p>
          <pre className="mt-2 font-mono text-sm whitespace-pre-wrap text-red">
            {compileError.line ? `Line ${compileError.line}: ` : ''}
            {compileError.message}
          </pre>
        </div>
      )}

      {/* Output: Tests and Console share one spot */}
      <div className="grid min-w-0 gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <Tabs<OutputTab> tabs={outputTabs} value={outputTab} onChange={setOutputTab} idPrefix={outputPrefix} label="Output" />
          <TestSummary results={flatResults} />
        </div>
        <section
          id={`${outputPrefix}-panel-tests`}
          role="tabpanel"
          aria-labelledby={`${outputPrefix}-tab-tests`}
          hidden={outputTab !== 'tests'}
          className="pixel-corners min-w-0 border-2 border-line bg-bg-1"
        >
          {isCode ? (
            codeRows.map((group, k) => (
              <div key={k} className={k > 0 ? 'border-t-2 border-line' : undefined}>
                {parts.length > 1 && (
                  <PartHeading
                    index={k}
                    title={parts[k].title}
                    passed={group.filter((r) => r.status === 'pass').length}
                    total={group.length}
                    ran={group.some((r) => r.status !== 'pending')}
                  />
                )}
                <ul aria-label={`Part ${k + 1} tests`}>
                  {group.map((r) => (
                    <CodeTestRow key={r.name} row={r} />
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <ul aria-label="Versions of the code under test">
              {rows.map((r) => (
                <TestingResultRow key={r.name} row={r} />
              ))}
            </ul>
          )}
        </section>
        <section
          id={`${outputPrefix}-panel-console`}
          role="tabpanel"
          aria-labelledby={`${outputPrefix}-tab-console`}
          hidden={outputTab !== 'console'}
          className="pixel-corners min-w-0 border-2 border-line bg-bg-1"
        >
          <Console entries={entries} compileError={consoleCleared ? undefined : compileError} language="typescript" onClear={() => setConsoleCleared(true)} />
        </section>
      </div>
    </div>
  );
}

/** "Part 1 of 3" and one button per part: a tick once it passes, a lock while it is closed. */
function PartStepper({
  parts,
  current,
  passed,
  isOpen,
  onPick,
}: {
  parts: string[];
  current: number;
  passed: boolean[];
  isOpen(k: number): boolean;
  onPick(k: number): void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3" data-testid="part-stepper">
      <p className="label shrink-0 text-xs" aria-live="polite">
        Part {current + 1} of {parts.length}
      </p>
      <div role="group" aria-label="Parts" className="flex gap-1">
        {parts.map((title, k) => {
          const open = isOpen(k);
          const selected = k === current;
          const state = passed[k] ? 'passed' : open ? 'open' : 'locked';
          return (
            <button
              key={k}
              type="button"
              onClick={() => onPick(k)}
              aria-current={selected ? 'step' : undefined}
              aria-label={`Part ${k + 1}: ${title}, ${state}`}
              title={title}
              data-state={state}
              className={`flex h-9 min-w-9 items-center justify-center gap-1 border-2 px-2 font-mono text-sm max-lg:h-10 max-lg:min-w-10 ${
                selected
                  ? 'border-cyan bg-bg-2 text-cyan'
                  : open
                    ? 'border-line bg-bg-1 text-text hover:border-line-bright'
                    : 'border-line bg-bg-0 text-text-dim opacity-60 hover:opacity-100'
              }`}
            >
              {k + 1}
              {passed[k] ? <PixelIcon glyph="tick" className="text-green" /> : !open ? <LockGlyph /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LockGlyph() {
  const rows = ['..####..', '.#....#.', '.#....#.', '########', '###..###', '###..###', '########', '........'];
  return (
    <svg viewBox="0 0 8 8" width="12" height="12" shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? <rect key={`${x},${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null)))}
    </svg>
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

