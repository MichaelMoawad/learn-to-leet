import type { Language } from '../content/schema';
import { Button3D } from '../ui/Button3D';
import type { ErrorInfo } from './protocol';
import type { ConsoleEntry } from './consoleLog';
import { PixelIcon, STATUS } from './TestList';

/**
 * Terminal-style output for the last run: each test's printed output under a dim header, then
 * its error in red. One scroll box (both axes) so long lines never widen the page.
 */
export function Console({
  entries,
  compileError,
  language,
  onClear,
}: {
  entries: ConsoleEntry[];
  compileError?: ErrorInfo;
  language: Language;
  onClear(): void;
}) {
  const empty = entries.length === 0 && !compileError;
  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b-2 border-line px-3 py-2">
        <p className="font-label text-[10px] tracking-[0.12em] text-text-dim uppercase">Last run, {language === 'python' ? 'Python' : 'JS / TS'}</p>
        <Button3D variant="ghost" size="sm" type="button" onClick={onClear} aria-disabled={empty || undefined} aria-controls="sandbox-console-log">
          Clear
        </Button3D>
      </div>
      <div
        id="sandbox-console-log"
        role="log"
        aria-label="Console output"
        tabIndex={0}
        data-testid="console-log"
        className="max-h-[360px] min-h-[96px] overflow-auto px-3 py-2 font-mono text-xs leading-[1.6] focus-visible:outline-offset-[-4px]"
      >
        {empty ? (
          <p className="font-body text-xs text-text-dim" data-testid="console-empty">
            Use {language === 'python' ? 'print()' : 'console.log()'} to log values. Output from each test shows here.
          </p>
        ) : (
          <div className="grid w-max min-w-full gap-2">
            {compileError && (
              <pre className="whitespace-pre text-red" data-testid="console-error">
                {compileError.line ? `Line ${compileError.line}: ` : ''}
                {compileError.message}
              </pre>
            )}
            {entries.map((e, i) => {
              const s = STATUS[e.status];
              return (
                <div key={i} data-testid="console-entry">
                  <p className="flex items-center gap-2 text-text-dim">
                    <PixelIcon glyph={s.glyph} className={`shrink-0 ${s.color}`} />
                    <span className="sr-only">{s.label}:</span>
                    <span>{e.name}</span>
                  </p>
                  {e.stdout ? (
                    <pre className="whitespace-pre text-text" data-testid="console-stdout">
                      {e.stdout}
                    </pre>
                  ) : (
                    !e.error && <p className="text-text-dim opacity-70">(no output)</p>
                  )}
                {e.error && (
                  <pre className="whitespace-pre text-red" data-testid="console-error">
                    {e.error}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
    </>
  );
}

export default Console;
