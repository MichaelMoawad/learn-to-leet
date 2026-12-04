// Building blocks shared by the design and story workspaces (SPEC 10.3): a notes box, the rubric
// checklist with its score, a reveal toggle, follow-up questions and "Mark as done". SelfCheckPanel
// puts the checklist and follow-ups under a code, testing, UI or quiz workspace (an item's `selfCheck`).
import { useId, useMemo, useState, type ReactNode } from 'react';
import type { SelfCheck } from '../content/interview-schema';
import { useStore } from '../app/store';
import { Button3D } from '../ui/Button3D';
import { Markdown } from '../ui/Markdown';
import { useRubricTicks, wordCount } from './useDrafts';

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h2 className="label text-xs">{children}</h2>
      {right}
    </div>
  );
}

/** A labelled textarea with its prompt and a live word count. */
export function NotesField({
  n,
  title,
  prompt,
  value,
  onChange,
  rows = 4,
  extra,
}: {
  n: number;
  title: string;
  prompt: string;
  value: string;
  onChange(value: string): void;
  rows?: number;
  extra?: ReactNode;
}) {
  const id = useId();
  const words = wordCount(value);
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="flex items-baseline gap-2 font-display text-base font-semibold text-text">
        <span aria-hidden="true" className="font-label text-xs text-magenta">
          {String(n).padStart(2, '0')}
        </span>
        {title}
      </label>
      <p id={`${id}-prompt`} className="text-sm text-text-dim">
        {prompt}
      </p>
      <textarea
        id={id}
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={`${id}-prompt ${id}-count`}
        spellCheck
        className="min-h-24 w-full resize-y border-2 border-line bg-bg-0 px-3 py-2 font-body text-sm leading-[1.6] text-text placeholder:text-text-dim focus:border-cyan"
      />
      <p id={`${id}-count`} className="flex flex-wrap justify-between gap-2 font-mono text-xs text-text-dim">
        <span>
          {words} {words === 1 ? 'word' : 'words'}
        </span>
        {extra}
      </p>
    </div>
  );
}

export interface RubricGroup {
  title?: string;
  points: { id: string; text: string }[];
}

/** "Check yourself": rubric points as checkboxes, with the score in the heading row. */
export function RubricChecklist({
  groups,
  ticks,
  onToggle,
  intro = 'Tick each point your answer covered. Be strict: half covered is not covered.',
  testId = 'rubric',
}: {
  groups: RubricGroup[];
  ticks: Set<string>;
  onToggle(id: string, on: boolean): void;
  intro?: string;
  testId?: string;
}) {
  const total = groups.reduce((n, g) => n + g.points.length, 0);
  const score = groups.reduce((n, g) => n + g.points.filter((p) => ticks.has(p.id)).length, 0);
  return (
    <section aria-label="Check yourself" className="pixel-corners grid gap-3 border-2 border-line bg-bg-1 p-4" data-testid={testId}>
      <SectionLabel
        right={
          <p className="font-mono text-sm text-text-dim" data-testid={`${testId}-score`} aria-live="polite">
            <span className={score === total ? 'text-green' : 'text-text'}>{score}</span> / {total}
          </p>
        }
      >
        Check yourself
      </SectionLabel>
      <p className="text-sm text-text-dim">{intro}</p>
      {groups.map((g, gi) => (
        <fieldset key={gi} className="grid gap-1">
          {g.title && <legend className="mb-1 font-display text-sm font-semibold text-text">{g.title}</legend>}
          {g.points.map((p) => {
            const on = ticks.has(p.id);
            return (
              <label
                key={p.id}
                className={`flex min-h-10 cursor-pointer items-start gap-3 border-2 px-2 py-2 text-sm ${on ? 'border-green-deep bg-green/5 text-text' : 'border-transparent text-text hover:border-line'}`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) => onToggle(p.id, e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--color-green)]"
                />
                <span className="min-w-0">{p.text}</span>
              </label>
            );
          })}
        </fieldset>
      ))}
    </section>
  );
}

/** A button that shows and hides a block of Markdown (model answer, example answer). */
export function Reveal({ label, hideLabel, paragraphs, testId }: { label: string; hideLabel: string; paragraphs: string[]; testId?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="grid gap-3">
      <div>
        <Button3D variant="secondary" size="sm" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? hideLabel : label}
        </Button3D>
      </div>
      {open && (
        <div id={id} className="pixel-corners border-2 border-violet-deep bg-bg-1 p-4" data-testid={testId}>
          <Markdown paragraphs={paragraphs} className="text-sm" />
        </div>
      )}
    </div>
  );
}

export function FollowUps({ questions }: { questions: string[] }) {
  return (
    <section aria-label="Follow-up questions" className="grid gap-2">
      <SectionLabel>They might push on</SectionLabel>
      <ul className="grid gap-2 text-sm">
        {questions.map((q, i) => (
          <li key={i} className="flex items-start gap-3">
            <span aria-hidden="true" className="mt-0.5 font-label text-xs text-cyan">
              ?
            </span>
            <span className="min-w-0">{q}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "Mark as done": the self-check workspaces are solved when the user says so. */
export function MarkDone({ storageKey, onSolved }: { storageKey: string; onSolved(): void }) {
  const done = useStore((s) => !!s.progress[storageKey]?.solved.done);
  return (
    <div className="flex flex-wrap items-center gap-3 border-t-2 border-line pt-4">
      <Button3D variant="success" size="md" onClick={onSolved} data-testid="mark-done" aria-describedby={`${storageKey}-done`}>
        {done ? 'Marked as done' : 'Mark as done'}
      </Button3D>
      <p id={`${storageKey}-done`} className="text-sm text-text-dim" data-testid="done-state">
        {done ? <span className="text-green">Done. Your notes stay here.</span> : 'Your notes save as you type.'}
      </p>
    </div>
  );
}

/**
 * An item's `selfCheck` under its workspace: "Check yourself" points as checkboxes (saved at once
 * under the `selfcheck` file key) and "They might push on". It never gates done.
 */
export function SelfCheckPanel({ selfCheck, storageKey }: { selfCheck: SelfCheck; storageKey: string }) {
  const [ticks, toggle] = useRubricTicks(storageKey, 'selfcheck');
  const groups = useMemo<RubricGroup[]>(() => [{ points: selfCheck.points.map((text, i) => ({ id: String(i), text })) }], [selfCheck]);
  return (
    <div className="grid min-w-0 gap-6 border-t-2 border-line pt-6" data-testid="self-check-panel">
      <RubricChecklist
        groups={groups}
        ticks={ticks}
        onToggle={toggle}
        intro="Tick what you could explain out loud, without notes, to an interviewer."
        testId="self-check"
      />
      <FollowUps questions={selfCheck.followUps} />
    </div>
  );
}
