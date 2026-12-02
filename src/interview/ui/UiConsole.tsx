// Console tab: the live preview's output since its last refresh, then each test's printed output
// from the last run. One scroll box so long lines never widen the page (as src/sandbox/Console.tsx).
import { Button3D } from '../../ui/Button3D';
import { PixelIcon, STATUS } from '../../sandbox/TestList';
import type { UiTestResult } from './runner';

export interface PreviewLine {
  level: string;
  text: string;
}

export function UiConsole({ preview, tests, onClear }: { preview: PreviewLine[]; tests: UiTestResult[]; onClear(): void }) {
  const printed = tests.filter((t) => t.logs);
  const empty = preview.length === 0 && printed.length === 0;
  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b-2 border-line px-3 py-2">
        <p className="font-label text-[10px] tracking-[0.12em] text-text-dim uppercase">Preview and last test run</p>
        <Button3D variant="ghost" size="sm" type="button" onClick={onClear} aria-disabled={empty || undefined} aria-controls="ui-console-log">
          Clear
        </Button3D>
      </div>
      <div
        id="ui-console-log"
        role="log"
        aria-label="Console output"
        tabIndex={0}
        data-testid="ui-console-log"
        className="max-h-[360px] min-h-[96px] overflow-auto px-3 py-2 font-mono text-xs leading-[1.6] focus-visible:outline-offset-[-4px]"
      >
        {empty ? (
          <p className="font-body text-xs text-text-dim">Use console.log() in your JS. Output from the preview and from each test shows here.</p>
        ) : (
          <div className="grid w-max min-w-full gap-2">
            {preview.length > 0 && (
              <div>
                <p className="text-text-dim">Preview</p>
                {preview.map((l, i) => (
                  <pre key={i} className={`whitespace-pre ${l.level === 'error' ? 'text-red' : l.level === 'warn' ? 'text-amber' : 'text-text'}`}>
                    {l.text}
                  </pre>
                ))}
              </div>
            )}
            {printed.map((t, i) => {
              const s = STATUS[t.status];
              return (
                <div key={i}>
                  <p className="flex items-center gap-2 text-text-dim">
                    <PixelIcon glyph={s.glyph} className={`shrink-0 ${s.color}`} />
                    <span className="sr-only">{s.label}:</span>
                    <span>{t.name}</span>
                  </p>
                  <pre className="whitespace-pre text-text">{t.logs}</pre>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

export default UiConsole;
