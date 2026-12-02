// The live preview: its own sandboxed iframe with real timers. It rebuilds 600 ms after the last
// edit, or at once on Refresh, and reports console output and errors up to the workspace.
import { useEffect, useRef, useState } from 'react';
import type { UiFiles } from '../../content/interview-schema';
import { Button3D } from '../../ui/Button3D';
import { buildPreviewDoc, newToken, PREVIEW_SANDBOX, type FrameMessage } from './runner';
import type { PreviewLine } from './UiConsole';

const REFRESH_DELAY_MS = 600;
const MAX_LINES = 200;

export function UiPreview({
  files,
  setup,
  onLog,
  onReload,
}: {
  files: UiFiles;
  setup?: string;
  onLog(line: PreviewLine): void;
  onReload(): void;
}) {
  const [doc, setDoc] = useState(() => ({ token: newToken(), files }));
  const frame = useRef<HTMLIFrameElement>(null);
  const focusBefore = useRef<Element | null>(null);
  const lines = useRef(0);
  const logRef = useRef(onLog);
  logRef.current = onLog;
  const reloadRef = useRef(onReload);
  reloadRef.current = onReload;

  const reload = (next: UiFiles) => {
    focusBefore.current = document.activeElement;
    lines.current = 0;
    reloadRef.current();
    setDoc({ token: newToken(), files: next });
  };

  // Debounced rebuild after edits.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => reload(files), REFRESH_DELAY_MS);
    return () => clearTimeout(id);
  }, [files.html, files.css, files.js, setup]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const data = event.data as FrameMessage;
      if (!data || data.__ltl !== doc.token) return;
      if (data.type === 'console') {
        if (lines.current++ < MAX_LINES) logRef.current({ level: data.level, text: data.text });
        else if (lines.current === MAX_LINES + 1) logRef.current({ level: 'warn', text: '(more output hidden)' });
      } else if (data.type === 'ready') {
        // The user's JS may call focus() on load; do not let a refresh pull focus out of the editor.
        const prev = focusBefore.current as HTMLElement | null;
        if (prev && prev !== frame.current && document.activeElement === frame.current && prev.isConnected) prev.focus({ preventScroll: true });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [doc.token]);

  return (
    <div className="pixel-corners border-2 border-line bg-bg-1" data-testid="ui-preview-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-line bg-bg-2 px-3 py-2">
        <p className="label text-xs">Live preview</p>
        <Button3D variant="ghost" size="sm" type="button" onClick={() => reload(files)}>
          Refresh
        </Button3D>
      </div>
      <iframe
        ref={frame}
        key={doc.token}
        title="Live preview of your page"
        sandbox={PREVIEW_SANDBOX}
        srcDoc={buildPreviewDoc(doc.files, setup, doc.token)}
        className="block h-[360px] w-full border-0 bg-white"
        data-testid="ui-preview"
      />
    </div>
  );
}

export default UiPreview;
