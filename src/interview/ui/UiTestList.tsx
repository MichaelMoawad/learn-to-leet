// Test rows for the UI workspace, grouped by part. The first failing row opens on its own to show
// the message, the test code and anything the page printed; the rest open on a tap.
import { useState } from 'react';
import { PixelIcon, STATUS } from '../../sandbox/TestList';
import type { UiTestResult } from './runner';

const formatMs = (ms: number) => (ms < 0.1 ? '<0.1 ms' : ms < 10 ? `${ms.toFixed(1)} ms` : `${Math.round(ms)} ms`);

function Field({ label, children, tone = 'text-text' }: { label: string; children: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <p className="label text-[10px]">{label}</p>
      <pre className={`mt-1 overflow-x-auto font-mono text-xs whitespace-pre-wrap break-words ${tone}`}>{children}</pre>
    </div>
  );
}

const isFailure = (r: UiTestResult) => r.status === 'fail' || r.status === 'timeout';

function Row({ result, defaultOpen }: { result: UiTestResult; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const s = STATUS[result.status];
  return (
    <li className="border-t-2 border-line first:border-t-0" data-status={result.status} data-testid="ui-test-row">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-bg-2 focus-visible:outline-offset-[-4px] max-lg:min-h-10"
      >
        <PixelIcon glyph={s.glyph} className={`shrink-0 ${s.color}`} />
        <span className="sr-only">{s.label}:</span>
        <span className="min-w-0 flex-1 truncate text-sm">{result.name}</span>
        {result.ms !== undefined && (result.status === 'pass' || result.status === 'fail') && (
          <span className="shrink-0 font-mono text-xs text-text-dim">{formatMs(result.ms)}</span>
        )}
        <span className={`shrink-0 font-mono text-xs text-text-dim transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true">
          ›
        </span>
      </button>
      {open && (
        <div className="grid gap-3 bg-bg-0/40 px-3 pt-1 pb-3 sm:pl-10">
          {result.message && (
            <Field label={result.status === 'timeout' ? 'Timed out' : 'What went wrong'} tone="text-red">
              {result.message}
            </Field>
          )}
          <Field label="Test">{result.code}</Field>
          {result.logs && <Field label="Printed">{result.logs}</Field>}
          {result.status === 'pending' && <p className="text-xs text-text-dim">Press Run tests to try this test.</p>}
        </div>
      )}
    </li>
  );
}

export interface PartGroup {
  title: string;
  index: number;
  results: UiTestResult[];
}

/** One block per part, "Part 1: Click to rate" over its rows. `runId` resets which rows are open. */
export function UiTestList({ groups, runId }: { groups: PartGroup[]; runId: number }) {
  const firstFailure = groups.flatMap((g) => g.results).find(isFailure);
  return (
    <div>
      {groups.map((g) => {
        const passed = g.results.filter((r) => r.status === 'pass').length;
        const ran = g.results.some((r) => r.status !== 'pending');
        return (
          <section key={g.index} aria-label={`Part ${g.index + 1} tests`} className="border-t-2 border-line first:border-t-0">
            <div className="flex items-center justify-between gap-3 bg-bg-2/60 px-3 py-1.5">
              <p className="label min-w-0 truncate text-[10px]">
                Part {g.index + 1}: {g.title}
              </p>
              <p className={`shrink-0 font-mono text-xs ${ran && passed === g.results.length ? 'text-green' : 'text-text-dim'}`}>
                {passed} / {g.results.length}
              </p>
            </div>
            <ul>
              {g.results.map((r, i) => (
                <Row key={`${runId}-${r.status}-${i}`} result={r} defaultOpen={r === firstFailure} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export default UiTestList;
