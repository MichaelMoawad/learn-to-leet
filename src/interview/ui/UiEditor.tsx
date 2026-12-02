// CodeMirror for the UI workspace's three files. Mirrors src/sandbox/Editor.tsx (same theme, keys
// and accessibility) with HTML, CSS and JS languages, so the shared sandbox editor stays untouched.
import { useMemo, useRef, type KeyboardEvent } from 'react';
import CodeMirror, { EditorView } from '@uiw/react-codemirror';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { tags as t } from '@lezer/highlight';
import { hangingIndent } from '../../sandbox/hangingIndent';

export type UiFileKey = 'html' | 'css' | 'js';

const theme = EditorView.theme(
  {
    '&': { backgroundColor: 'var(--bg-1)', color: 'var(--text)', fontSize: '14px' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.6', fontVariantLigatures: 'none' },
    '.cm-content': { padding: '12px 0', caretColor: 'var(--cyan)' },
    '.cm-gutters': { backgroundColor: 'var(--bg-1)', color: 'var(--text-dim)', border: 'none', borderRight: '2px solid var(--line)' },
    '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--bg-2) 70%, transparent)' },
    '.cm-activeLineGutter': { backgroundColor: 'var(--bg-2)', color: 'var(--text)' },
    '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--cyan)' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
      backgroundColor: 'color-mix(in srgb, var(--magenta) 30%, transparent) !important',
    },
    '.cm-matchingBracket': { backgroundColor: 'var(--bg-2)', outline: '1px solid var(--cyan-deep)' },
    '.cm-tooltip': { backgroundColor: 'var(--bg-2)', border: '2px solid var(--line)', color: 'var(--text)' },
    '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--line)', color: 'var(--text)' },
  },
  { dark: true },
);

const highlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: 'var(--magenta)' },
    { tag: [t.string, t.special(t.string), t.attributeValue], color: 'var(--green)' },
    { tag: [t.number, t.bool, t.null, t.atom, t.unit], color: 'var(--amber)' },
    { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--text-dim)', fontStyle: 'italic' },
    { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.function(t.propertyName)], color: 'var(--cyan)' },
    { tag: [t.typeName, t.className, t.definition(t.typeName), t.tagName], color: 'var(--violet)' },
    { tag: [t.attributeName, t.propertyName], color: 'var(--cyan)' },
    { tag: [t.self, t.special(t.variableName)], color: 'var(--violet)' },
    { tag: [t.operator, t.punctuation, t.bracket, t.angleBracket], color: 'var(--text-dim)' },
  ]),
);

const languageFor = (file: UiFileKey) => (file === 'html' ? html() : file === 'css' ? css() : javascript());

export function UiEditor({
  value,
  file,
  onChange,
  onRun,
  readOnly = false,
  label,
  describedBy,
}: {
  value: string;
  file: UiFileKey;
  onChange?: (code: string) => void;
  onRun?: () => void;
  readOnly?: boolean;
  label: string;
  describedBy?: string;
}) {
  const runRef = useRef(onRun);
  runRef.current = onRun;
  const viewRef = useRef<EditorView | null>(null);

  // Same key handling as the sandbox editor: Escape arms Tab-to-leave, Mod+Enter runs (caught in
  // the capture phase because Android Chrome drops the modifiers once CodeMirror re-dispatches).
  const onKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      viewRef.current?.setTabFocusMode(2000);
      return;
    }
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    runRef.current?.();
  };

  const extensions = useMemo(
    () => [
      languageFor(file),
      theme,
      highlight,
      EditorView.lineWrapping,
      hangingIndent,
      EditorView.contentAttributes.of(describedBy ? { 'aria-label': label, 'aria-describedby': describedBy } : { 'aria-label': label }),
    ],
    [file, label, describedBy],
  );

  return (
    <div data-testid="ui-editor" data-file={file} data-readonly={readOnly || undefined} onKeyDownCapture={onKeyDownCapture}>
      <CodeMirror
        value={value}
        onChange={onChange}
        onCreateEditor={(view) => {
          viewRef.current = view;
        }}
        extensions={extensions}
        readOnly={readOnly}
        editable={!readOnly}
        theme="none"
        minHeight="240px"
        maxHeight="520px"
        basicSetup={{ foldGutter: false, highlightActiveLine: !readOnly, highlightActiveLineGutter: !readOnly, autocompletion: true }}
      />
    </div>
  );
}

export default UiEditor;
