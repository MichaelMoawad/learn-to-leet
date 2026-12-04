import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { InterviewItem, InterviewLesson } from '../content/interview-schema';
import type { LessonProgress } from '../app/store';
import { useStore } from '../app/store';
import {
  INTERVIEW_TOTAL,
  interviewItems,
  interviewKey,
  interviewModules,
  interviewPath,
  isInterviewDone,
  interviewDoneCount,
  kindGroup,
  kindLabel,
  loadInterviewItem,
  type InterviewEntry,
  type KindFilter,
} from '../content/interview';
import { Chip, difficultyTone, type ChipTone } from '../ui/Chip';
import { PracticeHeader } from '../practice/PracticeHeader';
import { DoneMark, useDocTitle } from '../interview/pageParts';
import { interviewStatus } from '../interview/course';

const FILTERS: { id: KindFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'code', label: 'Code' },
  { id: 'browser', label: 'Browser' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'design', label: 'Design' },
  { id: 'story', label: 'Story' },
];

const kindTone: Record<InterviewEntry['workspace'], ChipTone> = { code: 'cyan', testing: 'cyan', ui: 'magenta', design: 'violet', story: 'amber', quiz: 'green' };

/** Every ready file, loaded in the background so cards and rows can show topic, difficulty and length. */
function useLoadedItems(): Record<string, InterviewItem> {
  const [items, setItems] = useState<Record<string, InterviewItem>>({});
  useEffect(() => {
    let live = true;
    for (const entry of interviewItems) {
      if (!entry.ready) continue;
      void loadInterviewItem(entry.slug).then((item) => live && item && setItems((all) => ({ ...all, [entry.slug]: item })));
    }
    return () => {
      live = false;
    };
  }, []);
  return items;
}

export default function InterviewHub() {
  const progress = useStore((s) => s.progress);
  const [filter, setFilter] = useState<KindFilter>('all');
  const loaded = useLoadedItems();
  useDocTitle('Interview | Learn to Leet');

  const done = interviewDoneCount(progress);
  const ready = interviewItems.filter((i) => i.ready).length;
  const shown = interviewItems.filter((i) => filter === 'all' || kindGroup[i.workspace] === filter);

  return (
    <div className="min-h-dvh">
      <PracticeHeader current="interview" />
      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-8">
        <section className="py-8 sm:py-12">
          <p className="label text-xs">Interview prep</p>
          <h1 className="glow-cyan mt-3 font-display text-2xl leading-none font-bold text-text sm:text-3xl">Beyond LeetCode</h1>
          <p className="mt-4 max-w-2xl text-text-dim">
            The practical rounds: async JavaScript, timed React and JavaScript theory quizzes, building a small system as requirements change, browser coding in plain JS, design
            conversations, behavioural stories and AI engineering. Learn each idea step by step, then drill it.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="font-mono text-lg text-text" data-testid="interview-done">
              <span className="text-green">{done}</span> / {INTERVIEW_TOTAL} done
            </p>
            <div className="h-3 w-48 border-2 border-line bg-bg-1" aria-hidden="true">
              <div className="h-full bg-green" style={{ width: `${(done / INTERVIEW_TOTAL) * 100}%` }} />
            </div>
            <p className="text-sm text-text-dim">
              {ready} of {INTERVIEW_TOTAL} ready to try
            </p>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t-2 border-line pt-6">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kind">
            <span className="label text-xs text-text-dim max-sm:hidden" aria-hidden="true">
              Kind
            </span>
            {FILTERS.map((f) => (
              <FilterButton key={f.id} pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.label}
              </FilterButton>
            ))}
          </div>
          <p className="text-sm text-text-dim sm:ml-auto" aria-live="polite">
            Showing {shown.length} of {INTERVIEW_TOTAL}
          </p>
        </div>

        {interviewModules.map((m, mi) => {
          const all = interviewItems.filter((i) => i.module === m.slug);
          const items = shown.filter((i) => i.module === m.slug);
          if (!items.length) return null;
          const lessons = items.filter((i) => i.kind === 'lesson');
          const drills = items.filter((i) => i.kind === 'drill');
          const id = `interview-${m.slug}`;
          return (
            <section key={m.slug} aria-labelledby={id} className="pt-10" data-testid="interview-module">
              <p className="label text-xs">Module {mi + 1}</p>
              <div className="mt-2 flex items-baseline justify-between gap-3">
                <h2 id={id} className="font-display text-xl leading-tight font-semibold">
                  {m.title}
                </h2>
                <p className="font-mono text-sm text-text-dim">
                  {interviewDoneCount(progress, all)} / {all.length}
                </p>
              </div>
              <p className="mt-2 max-w-2xl text-text-dim">{m.blurb}</p>
              {lessons.length > 0 && (
                <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label={`${m.title} lessons`}>
                  {lessons.map((e) => (
                    <li key={e.slug} className="flex">
                      {e.ready ? (
                        <LessonCard entry={e} lesson={loaded[e.slug] as InterviewLesson | undefined} progress={progress[interviewKey(e.slug)]} />
                      ) : (
                        <ComingSoonCard entry={e} />
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {drills.length > 0 && (
                <>
                  <h3 className="label mt-6 text-xs text-text-dim">Practice questions</h3>
                  <ul className="pixel-corners mt-3 border-2 border-line bg-bg-1" aria-label={`${m.title} practice questions`}>
                    {drills.map((e) => (
                      <DrillRow key={e.slug} entry={e} item={loaded[e.slug]} done={isInterviewDone(progress, e.slug)} />
                    ))}
                  </ul>
                </>
              )}
            </section>
          );
        })}
      </main>
    </div>
  );
}

function FilterButton({ pressed, onClick, children }: { pressed: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`h-8 border-2 px-3 font-label text-xs tracking-[0.12em] uppercase max-lg:h-10 ${
        pressed ? 'border-cyan bg-bg-2 text-cyan' : 'border-line bg-bg-1 text-text-dim hover:border-line-bright hover:text-text'
      }`}
    >
      {children}
    </button>
  );
}

function LessonCard({ entry, lesson, progress }: { entry: InterviewEntry; lesson?: InterviewLesson; progress?: LessonProgress }) {
  const status = interviewStatus(progress);
  return (
    <Link
      to={interviewPath(entry)}
      className="group pixel-corners flex w-full flex-col border-2 border-line bg-bg-1 p-4 hover:border-cyan-deep hover:bg-bg-2"
      data-testid="interview-lesson-card"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="font-label text-xs tracking-[0.12em] text-text-dim uppercase">Lesson {entry.n}</span>
        {status && <Chip tone={status.tone}>{status.text}</Chip>}
      </div>
      <h3 className="mt-2 font-display text-lg leading-tight font-semibold text-text group-hover:text-cyan">{entry.title}</h3>
      <p className="mt-1 min-h-5 text-sm text-text-dim">{lesson?.topic}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Chip tone={kindTone[entry.workspace]}>{kindLabel[entry.workspace]}</Chip>
        {lesson && <Chip tone={difficultyTone[lesson.difficulty]}>{lesson.difficulty}</Chip>}
        {lesson && <Chip>{lesson.minutes} min</Chip>}
        {lesson && <Chip>{lesson.steps.length} steps</Chip>}
      </div>
    </Link>
  );
}

function ComingSoonCard({ entry }: { entry: InterviewEntry }) {
  return (
    <div className="pixel-corners flex w-full flex-col border-2 border-dashed border-line bg-bg-0/60 p-4" aria-disabled="true">
      <span className="font-label text-xs tracking-[0.12em] text-text-dim uppercase">Coming soon</span>
      <h3 className="mt-2 font-display text-lg leading-tight font-semibold text-text-dim">{entry.title}</h3>
    </div>
  );
}

function DrillRow({ entry, item, done }: { entry: InterviewEntry; item?: InterviewItem; done: boolean }) {
  const body = (
    <>
      <span className={`min-w-0 flex-1 basis-48 ${entry.ready ? 'text-text group-hover:text-cyan' : 'text-text-dim'}`}>
        <span className="font-medium">{entry.title}</span>
        {item && <span className="mt-0.5 block text-sm text-text-dim">{item.topic}</span>}
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <Chip tone={kindTone[entry.workspace]}>{kindLabel[entry.workspace]}</Chip>
        {item && <Chip tone={difficultyTone[item.difficulty]}>{item.difficulty}</Chip>}
        {entry.ready ? <DoneMark done={done} /> : <span className="label text-[10px] text-text-dim">Coming soon</span>}
      </span>
    </>
  );
  const cls = 'flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3';
  return (
    <li className="border-t-2 border-line first:border-t-0" data-testid="interview-drill-row" data-ready={entry.ready}>
      {entry.ready ? (
        <Link to={interviewPath(entry)} className={`group ${cls} hover:bg-bg-2 focus-visible:outline-offset-[-4px]`}>
          {body}
        </Link>
      ) : (
        <div className={cls} aria-disabled="true">
          {body}
        </div>
      )}
    </li>
  );
}
