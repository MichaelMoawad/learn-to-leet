import { useEffect, useMemo, useState, type HTMLAttributes } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { PracticeProblem } from '../content/schema';
import { getLesson } from '../content';
import { PRACTICE_TOTAL, getPracticeItem, loadPracticeProblem, neighbourProblem, practiceFromLesson, type PracticeItem } from '../content/practice';
import { useStore } from '../app/store';
import { clientNav } from '../app/nav';
import { MotionRoot } from '../app/MotionRoot';
import { Sandbox, type SandboxProblem } from '../sandbox/Sandbox';
import { ProblemCard } from '../lesson/ProblemCard';
import { useWideLayout } from '../lesson/useWideLayout';
import { PracticeHeader } from '../practice/PracticeHeader';
import { SolvedMarks } from '../practice/SolvedMarks';
import { practiceSolved } from '../practice/progress';
import { Button3D } from '../ui/Button3D';
import { Chip, difficultyTone } from '../ui/Chip';
import { Panel } from '../ui/Panel';
import { Tabs, tabId, tabPanelId } from '../ui/Tabs';
import NotFound from './NotFound';

type PracticeTab = 'problem' | 'code';
const TABS = [
  { id: 'problem' as const, label: 'Problem' },
  { id: 'code' as const, label: 'Code' },
];
const PREFIX = 'practice';

export default function PracticePage() {
  const { slug = '' } = useParams();
  const item = getPracticeItem(slug);
  if (!item) return <NotFound />;
  if (!item.ready) return <ComingSoon item={item} />;
  return (
    <MotionRoot>
      <Loader key={slug} item={item} />
    </MotionRoot>
  );
}

/** Lesson-backed problems are ready at once; files arrive as their own small chunk. */
function Loader({ item }: { item: PracticeItem }) {
  const [problem, setProblem] = useState<PracticeProblem | null>(() => {
    const lesson = item.lesson ? getLesson(item.lesson) : undefined;
    return lesson ? practiceFromLesson(item, lesson) : null;
  });
  useEffect(() => {
    if (problem) return;
    let live = true;
    void loadPracticeProblem(item.slug).then((p) => live && setProblem(p ?? null));
    return () => {
      live = false;
    };
  }, [item.slug, problem]);

  useEffect(() => {
    document.title = `${item.title} | Practice | Learn to Leet`;
    return () => {
      document.title = 'Learn to Leet';
    };
  }, [item.title]);

  if (!problem) return <div className="min-h-dvh" aria-busy="true" />;
  return <PracticeView item={item} problem={problem} />;
}

function PracticeView({ item, problem }: { item: PracticeItem; problem: PracticeProblem }) {
  const wide = useWideLayout();
  const [tab, setTab] = useState<PracticeTab>('problem');
  const sandboxProblem = useMemo<SandboxProblem>(() => ({ ...problem, storageScope: 'practice' }), [problem]);
  const progress = useStore((s) => s.progress);
  const solved = practiceSolved(progress, item);
  const navigate = useNavigate();

  const panel = (id: PracticeTab): HTMLAttributes<HTMLDivElement> =>
    wide
      ? { role: 'region', 'aria-label': id === 'problem' ? 'Problem' : 'Code' }
      : { role: 'tabpanel', id: tabPanelId(PREFIX, id), 'aria-labelledby': tabId(PREFIX, id) };
  const hide = (id: PracticeTab) => (tab === id ? '' : 'max-lg:hidden');

  return (
    <div className="min-h-dvh lg:flex lg:h-dvh lg:min-h-[640px] lg:flex-col">
      <PracticeHeader />
      <ProblemNav item={item} />
      <main className="mx-auto flex w-full max-w-[1920px] flex-col gap-3 px-4 pt-4 pb-10 sm:px-6 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-8 lg:pt-5 lg:pb-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Tabs<PracticeTab> tabs={TABS} value={tab} onChange={setTab} idPrefix={PREFIX} label="Pane" className="lg:hidden" />
        <div {...panel('problem')} className={`min-w-0 lg:-m-2 lg:min-h-0 lg:overflow-y-auto lg:p-2 lg:pr-4 ${hide('problem')}`}>
          <div className="mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <Chip>LC {item.lc}</Chip>
              <Chip tone={difficultyTone[item.difficulty]}>{item.difficulty}</Chip>
              <Chip tone="cyan">{item.category}</Chip>
              {problem.pattern && <Chip tone="violet">{problem.pattern}</Chip>}
            </div>
            <h1 className="mt-3 font-display text-xl leading-tight font-semibold sm:text-2xl">{item.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <SolvedMarks solved={solved} />
              {item.lesson && (
                <Button3D variant="secondary" size="sm" href={`/learn/${item.lesson}`} onClick={clientNav(navigate, `/learn/${item.lesson}`)}>
                  Watch the lesson
                </Button3D>
              )}
            </div>
          </div>
          <ProblemCard problem={problem.problem} />
        </div>
        <div {...panel('code')} className={`min-w-0 lg:-m-2 lg:min-h-0 lg:overflow-y-auto lg:p-2 lg:pr-3 ${hide('code')}`}>
          <Sandbox problem={sandboxProblem} problemButton={false} />
        </div>
      </main>
    </div>
  );
}

/** Back to the list, position, and the nearest ready problems either side. */
function ProblemNav({ item }: { item: PracticeItem }) {
  const prev = neighbourProblem(item.slug, -1);
  const next = neighbourProblem(item.slug, 1);
  const link = 'inline-flex h-8 items-center border-2 border-line bg-bg-1 px-3 font-label text-xs tracking-[0.12em] text-cyan uppercase hover:border-cyan max-lg:h-10';
  const off = 'inline-flex h-8 items-center border-2 border-line px-3 font-label text-xs tracking-[0.12em] text-text-dim uppercase max-lg:h-10';
  return (
    <nav aria-label="Problems" className="border-b-2 border-line">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
        <Link to="/practice" className="text-sm text-cyan underline-offset-4 hover:underline max-lg:inline-flex max-lg:min-h-10 max-lg:items-center">
          ‹ All problems
        </Link>
        <p className="text-sm text-text-dim max-sm:hidden">
          {item.category} <span aria-hidden="true" className="px-1 text-line-bright">/</span> problem {item.n} of {PRACTICE_TOTAL}
        </p>
        <div className="ml-auto flex gap-2">
          {prev ? (
            <Link to={`/practice/${prev.slug}`} className={link} aria-label={`Previous problem: ${prev.title}`}>
              ‹ Prev
            </Link>
          ) : (
            <span className={off} aria-disabled="true">
              ‹ Prev
            </span>
          )}
          {next ? (
            <Link to={`/practice/${next.slug}`} className={link} aria-label={`Next problem: ${next.title}`}>
              Next ›
            </Link>
          ) : (
            <span className={off} aria-disabled="true">
              Next ›
            </span>
          )}
        </div>
      </div>
    </nav>
  );
}

function ComingSoon({ item }: { item: PracticeItem }) {
  const navigate = useNavigate();
  useEffect(() => {
    document.title = `${item.title} | Practice | Learn to Leet`;
    return () => {
      document.title = 'Learn to Leet';
    };
  }, [item.title]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-16">
      <Panel className="p-6">
        <p className="label text-xs">Coming soon</p>
        <h1 className="mt-3 font-display text-xl font-semibold">{item.title}</h1>
        <p className="mt-3 text-text-dim">This practice problem is still being written. Plenty of others are ready.</p>
        <div className="mt-6">
          <Button3D href="/practice" onClick={clientNav(navigate, '/practice')}>
            All problems
          </Button3D>
        </div>
      </Panel>
    </main>
  );
}
