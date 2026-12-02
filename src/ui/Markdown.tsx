import type { ComponentProps } from 'react';
import MarkdownToJsx from 'markdown-to-jsx';

/** Inline code longer than this may wrap; shorter spans stay on one line. */
const WRAP_AFTER = 24;

/** Inline code: short spans never break, long ones wrap so they cannot overflow a phone screen. */
function InlineCode({ children, className, ...rest }: ComponentProps<'code'>) {
  const text = typeof children === 'string' ? children : Array.isArray(children) ? children.join('') : '';
  const wrap = text.length > WRAP_AFTER;
  return (
    <code {...rest} className={[className, wrap ? 'md-wrap' : ''].filter(Boolean).join(' ') || undefined}>
      {children}
    </code>
  );
}

const overrides = { code: { component: InlineCode } };
const blockOptions = { forceBlock: true, disableParsingRawHTML: true, disableAutoLink: true, overrides } as const;
const inlineOptions = { forceInline: true, disableParsingRawHTML: true, disableAutoLink: true, overrides } as const;

/**
 * Renders the lesson Markdown subset (**bold**, *em*, `code`, "- " lists).
 * Pass one string per paragraph; styles come from the `.md` rules in global.css.
 */
export function Markdown({
  paragraphs,
  inline = false,
  className = '',
}: {
  paragraphs: string | string[];
  inline?: boolean;
  className?: string;
}) {
  const list = Array.isArray(paragraphs) ? paragraphs : [paragraphs];
  if (inline) {
    return (
      <span className={`md ${className}`}>
        {list.map((p, i) => (
          <MarkdownToJsx key={i} options={inlineOptions}>
            {p}
          </MarkdownToJsx>
        ))}
      </span>
    );
  }
  return (
    <div className={`md ${className}`}>
      {list.map((p, i) => (
        <MarkdownToJsx key={i} options={blockOptions}>
          {p}
        </MarkdownToJsx>
      ))}
    </div>
  );
}

export default Markdown;
