// Result rows for the code and testing workspaces, in the LeetCode test list's look (same glyphs,
// row height and expand behaviour). A code row opens to the test's code, the message and anything
// printed; a testing row opens to how each of the user's tests did on that version.
import { useState, type ReactNode } from 'react';
import { PixelIcon, STATUS } from '../../sandbox/TestList';
import type { ErrorInfo, TestStatus } from '../../sandbox/protocol';
import type { TestingRow } from './results';

const formatMs = (ms: number) => (ms < 0.1 ? '<0.1 ms' : ms < 10 ? `${ms.toFixed(1)} ms` : `${Math.round(ms)} ms`);

function Field({ label, children, tone = 'text-text' }: { label: string; children: ReactNode; tone?: string }) {
  return (
    <div className="min-w-0">
      <p className="label text-[10px]">{label}</p>
      <pre className={`mt-1 overflow-x-auto font-mono text-xs whitespace-pre-wrap break-words ${tone}`}>{children}</pre>
    </div>
  );
}

const errorText = (e: ErrorInfo) => (e.line ? `Line ${e.line} of your code: ${e.message}` : e.message);

function RowShell({ status, name, ms, children, testId }: { status: TestStatus; name: string; ms?: number; children: ReactNode; testId: string }) {
  const [open, setOpen] = useState(false);
  const s = STATUS[status];
  return (
    <li className="border-t-2 border-line first:border-t-0" data-status={status} data-testid={testId}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-bg-2 focus-visible:outline-offset-[-4px] max-lg:min-h-10"
      >
        <PixelIcon glyph={s.glyph} className={`shrink-0 ${s.color}`} />
        <span className="sr-only">{s.label}:</span>
        <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
        {ms !== undefined && status !== 'skipped' && status !== 'pending' && status !== 'running' && (
          <span className="shrink-0 font-mono text-xs text-text-dim">{status === 'timeout' ? `>${Math.round(ms)} ms` : formatMs(ms)}</span>
        )}
        <span className={`shrink-0 font-mono text-xs text-text-dim transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true">
          ›
        </span>
      </button>
      {open && <div className="grid gap-3 bg-bg-0/40 px-3 pt-1 pb-3 sm:pl-10">{children}</div>}
    </li>
  );
}

function StatusNote({ status }: { status: TestStatus }) {
  if (status === 'pending') return <p className="text-xs text-text-dim">Press Run to try this test.</p>;
  if (status === 'skipped') return <p className="text-xs text-text-dim">Skipped because the run stopped before this test.</p>;
  if (status === 'running') return <p className="text-xs text-text-dim">Running.</p>;
  return null;
}

export interface CodeRow {
  name: string;
  code: string;
  status: TestStatus;
  error?: ErrorInfo;
  stdout: string;
  ms?: number;
}

/** One script test: its code, then the message and anything printed. */
export function CodeTestRow({ row }: { row: CodeRow }) {
  return (
    <RowShell status={row.status} name={row.name} ms={row.ms} testId="script-test">
      <Field label="Test">{row.code}</Field>
      {row.error && (
        <Field label={row.status === 'timeout' ? 'Timed out' : 'What went wrong'} tone="text-red">
          {errorText(row.error)}
        </Field>
      )}
      {row.status === 'pass' && <p className="text-xs text-green">Passed.</p>}
      {row.stdout && <Field label="Printed">{row.stdout.replace(/\n$/, '')}</Field>}
      <StatusNote status={row.status} />
    </RowShell>
  );
}

/** One version of the code under test, with every one of the user's tests against it. */
export function TestingResultRow({ row }: { row: TestingRow }) {
  return (
    <RowShell status={row.status} name={row.name} testId="testing-row">
      <p className="text-sm">{row.detail}</p>
      {row.tests.length > 0 && (
        <div className="min-w-0">
          <p className="label text-[10px]">Your tests on this version</p>
          <ul className="mt-1 grid gap-1.5">
            {row.tests.map((t, i) => {
              const s = STATUS[t.status];
              return (
                <li key={i} className="flex min-w-0 items-start gap-2 text-xs">
                  <PixelIcon glyph={s.glyph} className={`mt-px shrink-0 ${s.color}`} />
                  <span className="sr-only">{s.label}:</span>
                  <span className="min-w-0">
                    <span className="break-words">{t.name}</span>
                    {t.error && <span className="mt-0.5 block font-mono break-words whitespace-pre-wrap text-red">{t.error.message}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {row.stdout && <Field label="Printed">{row.stdout}</Field>}
    </RowShell>
  );
}

/** A part's heading inside the Tests panel: "Part 1: The basic polyfill", then its count. */
export function PartHeading({ index, title, passed, total, ran }: { index: number; title: string; passed: number; total: number; ran: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b-2 border-line bg-bg-2 px-3 py-1.5">
      <h3 className="label min-w-0 truncate text-[10px]">
        Part {index + 1}: {title}
      </h3>
      <p className={`shrink-0 font-mono text-xs ${ran && passed === total ? 'text-green' : 'text-text-dim'}`}>{ran ? `${passed} / ${total}` : `${total} tests`}</p>
    </div>
  );
}
