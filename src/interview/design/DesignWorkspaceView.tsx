// Design round workspace (SPEC 10.3): a timer for the time box, one notes box per section in
// interview order, then "Check yourself" against the rubric, the model answer and follow-ups.
// Notes save under `notes:<i>`, rubric ticks under `rubric`.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DesignWorkspace } from '../../content/interview-schema';
import type { WorkspaceProps } from '../workspaceProps';
import { Button3D } from '../../ui/Button3D';
import { useDraftTexts, useRubricTicks, wordCount } from '../useDrafts';
import { FollowUps, MarkDone, NotesField, Reveal, RubricChecklist, SectionLabel, type RubricGroup } from '../selfCheck';

export default function DesignWorkspaceView({ workspace, storageKey, onSolved }: WorkspaceProps<DesignWorkspace>) {
  const keys = useMemo(() => workspace.sections.map((_, i) => `notes:${i}`), [workspace]);
  const [texts, write] = useDraftTexts(storageKey, keys);
  const [ticks, toggle] = useRubricTicks(storageKey);
  const groups = useMemo<RubricGroup[]>(
    () => workspace.rubric.map((g, gi) => ({ title: g.title, points: g.points.map((text, pi) => ({ id: `${gi}.${pi}`, text })) })),
    [workspace],
  );
  const total = keys.reduce((n, k) => n + wordCount(texts[k]), 0);

  return (
    <div className="grid min-w-0 gap-6" data-testid="design-workspace">
      <Timer minutes={workspace.timeBox} />

      <section aria-label="Your notes" className="grid gap-5">
        <SectionLabel right={<span className="font-mono text-xs text-text-dim">{total} words in all</span>}>Your notes</SectionLabel>
        {workspace.sections.map((s, i) => (
          <NotesField key={i} n={i + 1} title={s.title} prompt={s.prompt} value={texts[keys[i]]} onChange={(v) => write(keys[i], v)} />
        ))}
      </section>

      <RubricChecklist groups={groups} ticks={ticks} onToggle={toggle} />
      <Reveal label="Show model answer" hideLabel="Hide model answer" paragraphs={workspace.modelAnswer} testId="model-answer" />
      <FollowUps questions={workspace.followUps} />
      <MarkDone storageKey={storageKey} onSolved={onSolved} />
    </div>
  );
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** Counts down the time box. Start, Pause, Reset. Local to the visit: a timer is for one attempt. */
function Timer({ minutes }: { minutes: number }) {
  const full = minutes * 60_000;
  const [left, setLeft] = useState(full);
  const [running, setRunning] = useState(false);
  const deadline = useRef(0);

  useEffect(() => {
    if (!running) return;
    deadline.current = Date.now() + left;
    const id = setInterval(() => {
      const ms = deadline.current - Date.now();
      if (ms <= 0) {
        setLeft(0);
        setRunning(false);
      } else setLeft(ms);
    }, 250);
    return () => clearInterval(id);
    // `left` is read once when the timer starts; the interval owns it after that.
  }, [running]);

  const up = left === 0;
  const started = left < full;
  const fraction = left / full;
  return (
    <section aria-label="Timer" className="pixel-corners flex flex-wrap items-center gap-x-4 gap-y-3 border-2 border-line bg-bg-1 p-4" data-testid="timer">
      <div className="min-w-0 flex-1">
        <p className="label text-xs">Time box, {minutes} min</p>
        <p
          className={`mt-1 font-mono text-xl leading-none tabular-nums ${up ? 'text-red' : running ? 'text-cyan' : 'text-text'}`}
          role="timer"
          aria-live="off"
          aria-label={`${fmt(left)} left`}
        >
          {fmt(left)}
        </p>
        <div className="mt-2 h-2 w-full max-w-48 border-2 border-line bg-bg-0" aria-hidden="true">
          <div className={`h-full ${fraction < 0.2 ? 'bg-amber' : 'bg-cyan'}`} style={{ width: `${fraction * 100}%` }} />
        </div>
        {up && (
          <p role="status" className="mt-2 text-sm text-red">
            Time is up. Wrap up out loud, then check yourself below.
          </p>
        )}
      </div>
      <div className="flex gap-2">
        {running ? (
          <Button3D variant="secondary" size="sm" onClick={() => setRunning(false)}>
            Pause
          </Button3D>
        ) : (
          <Button3D variant="primary" size="sm" onClick={() => setRunning(true)} disabled={up}>
            {started ? 'Resume' : 'Start'}
          </Button3D>
        )}
        <Button3D
          variant="ghost"
          size="sm"
          onClick={() => {
            setRunning(false);
            setLeft(full);
          }}
          disabled={!started}
        >
          Reset
        </Button3D>
      </div>
    </section>
  );
}
