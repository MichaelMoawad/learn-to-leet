// Behavioural story workspace (SPEC 10.3): the question, what the interviewer listens for, one box
// per story field with word counts and a speaking-time estimate, then the rubric, an example answer
// and follow-ups. Fields save under `story:<i>`, rubric ticks under `rubric`.
import { useMemo } from 'react';
import type { StoryWorkspace } from '../../content/interview-schema';
import type { WorkspaceProps } from '../workspaceProps';
import { useDraftTexts, useRubricTicks, wordCount } from '../useDrafts';
import { TARGET_SECONDS, WORDS_PER_MINUTE, clock, lengthVerdict, speakingSeconds } from './speaking';
import { FollowUps, MarkDone, NotesField, Reveal, RubricChecklist, SectionLabel, type RubricGroup } from '../selfCheck';

export default function StoryWorkspaceView({ workspace, storageKey, onSolved }: WorkspaceProps<StoryWorkspace>) {
  const keys = useMemo(() => workspace.fields.map((_, i) => `story:${i}`), [workspace]);
  const [texts, write] = useDraftTexts(storageKey, keys);
  const [ticks, toggle] = useRubricTicks(storageKey);
  const groups = useMemo<RubricGroup[]>(() => [{ points: workspace.rubric.map((text, i) => ({ id: String(i), text })) }], [workspace]);

  const words = keys.reduce((n, k) => n + wordCount(texts[k]), 0);
  const sec = speakingSeconds(words);
  const verdict = lengthVerdict(sec);
  const scale = TARGET_SECONDS * 1.5; // the meter runs to 3 minutes
  const fill = Math.min(1, sec / scale);
  const tone = verdict.tone === 'good' ? 'bg-green' : verdict.tone === 'long' ? 'bg-amber' : 'bg-cyan';

  return (
    <div className="grid min-w-0 gap-6" data-testid="story-workspace">
      <section aria-label="The question" className="pixel-corners border-2 border-line bg-bg-1 p-4">
        <p className="label text-xs">The question</p>
        <p className="mt-2 font-display text-lg leading-snug text-text">{workspace.question}</p>
        <p className="label mt-4 text-xs text-text-dim">What they listen for</p>
        <ul className="mt-2 grid gap-1.5 text-sm">
          {workspace.listensFor.map((l, i) => (
            <li key={i} className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-0.5 font-label text-xs text-magenta">
                ▪
              </span>
              <span className="min-w-0">{l}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Your story" className="grid gap-5">
        <SectionLabel>Your story</SectionLabel>
        {workspace.fields.map((f, i) => (
          <NotesField key={i} n={i + 1} title={f.title} prompt={f.prompt} value={texts[keys[i]]} onChange={(v) => write(keys[i], v)} rows={3} />
        ))}
        <div className="pixel-corners grid gap-2 border-2 border-line bg-bg-1 p-4" data-testid="speaking-time">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="label text-xs">Spoken length</p>
            <p className="font-mono text-sm text-text">
              {words} words, about <span className="text-cyan">{clock(sec)}</span> <span className="text-text-dim">of {clock(TARGET_SECONDS)}</span>
            </p>
          </div>
          <div className="relative h-3 border-2 border-line bg-bg-0" aria-hidden="true">
            <div className={`h-full ${tone}`} style={{ width: `${fill * 100}%` }} />
            <div className="absolute inset-y-[-4px] w-0.5 bg-text" style={{ left: `${(TARGET_SECONDS / scale) * 100}%` }} />
          </div>
          <p className={`text-sm ${verdict.tone === 'long' ? 'text-amber' : verdict.tone === 'good' ? 'text-green' : 'text-text-dim'}`} aria-live="polite">
            {verdict.text}
          </p>
          <p className="text-xs text-text-dim">Estimated at {WORDS_PER_MINUTE} words a minute. Aim for about 2 minutes, then let them ask.</p>
        </div>
      </section>

      <RubricChecklist groups={groups} ticks={ticks} onToggle={toggle} />
      <Reveal label="Show an example answer" hideLabel="Hide the example answer" paragraphs={workspace.example} testId="example-answer" />
      <FollowUps questions={workspace.followUps} />
      <MarkDone storageKey={storageKey} onSolved={onSolved} />
    </div>
  );
}
