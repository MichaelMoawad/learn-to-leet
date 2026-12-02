// Hanging indent for wrapped lines, shared by the sandbox and UI editors. With line wrapping on, a
// long line's continuation rows start at column 0, so at phone width they read as new lines with
// no number and the gutter looks out of step. This indents each continuation row to the line's own
// indentation plus two columns, so every row sits under its numbered line.
import { Decoration, EditorView, RangeSetBuilder, ViewPlugin, type DecorationSet, type ViewUpdate } from '@uiw/react-codemirror';

/** Extra columns a continuation row sits past the line's indentation. */
const HANG = 2;
/** Cap on the continuation indent, so deep nesting still leaves room for text at phone width. */
const MAX = 16;
/** CodeMirror's own left padding on `.cm-line`. */
const PAD = '6px';

const cache = new Map<number, Decoration>();
function hangFor(columns: number): Decoration {
  let deco = cache.get(columns);
  if (!deco) {
    const ch = Math.min(columns + HANG, MAX);
    deco = Decoration.line({ attributes: { style: `padding-left: calc(${PAD} + ${ch}ch); text-indent: -${ch}ch` } });
    cache.set(columns, deco);
  }
  return deco;
}

function build(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const tabSize = view.state.tabSize;
  let last = -1;
  for (const { from, to } of view.visibleRanges) {
    for (let pos = from; pos <= to; ) {
      const line = view.state.doc.lineAt(pos);
      if (line.length > 0 && line.from > last) {
        last = line.from;
        let columns = 0;
        for (const char of line.text) {
          if (char === ' ') columns += 1;
          else if (char === '\t') columns += tabSize - (columns % tabSize);
          else break;
        }
        builder.add(line.from, line.from, hangFor(columns));
      }
      pos = line.to + 1;
    }
  }
  return builder.finish();
}

export const hangingIndent = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = build(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) this.decorations = build(update.view);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);
