import { useState, type HTMLAttributes } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { InterviewDrill } from '../content/interview-schema';
import { getInterviewItem, interviewKey, isInterviewDone, kindLabel, neighbourDrill, type InterviewEntry } from '../content/interview';
import { useStore } from '../app/store';
import { clientNav } from '../app/nav';
import { MotionRoot } from '../app/MotionRoot';
import { ProblemCard } from '../lesson/ProblemCard';
import { useWideLayout } from '../lesson/useWideLayout';
import { PracticeHeader } from '../practice/PracticeHeader';
import { WorkspaceView } from '../interview/WorkspaceView';
import { DoneMark, InterviewComingSoon, useDocTitle, useInterviewItem } from '../interview/pageParts';
import { Button3D } from '../ui/Button3D';
import { Chip, difficultyTone } from '../ui/Chip';
import { Tabs, tabId, tabPanelId } from '../ui/Tabs';
import NotFound from './NotFound';

type DrillTab = 'problem' | 'work';
const TABS = [
  { id: 'problem' as const, label: 'Problem' },
  { id: 'work' as const, label: 'Work' },
];
const PREFIX = 'drill';

/** `/interview/drill/:slug`: prompt on the left, workspace on the right (SPEC 10.1). */
export default function InterviewDrillPage() {
  const { slug = '' } = useParams();
  const entry = getInterviewItem(slug);
  if (!entry || entry.kind !== 'drill') return <NotFound />;
  if (!entry.ready) return <InterviewComingSoon entry={entry} />;
  return (
    <MotionRoot>
      <Loader key={slug} entry={entry} />
    </MotionRoot>
  );
}

function Loader({ entry }: { entry: InterviewEntry }) {
  const drill = useInterviewItem<InterviewDrill>(entry);
  useDocTitle(`${entry.title} | Interview | Learn to Leet`);
  if (!drill) return <div className="min-h-dvh" aria-busy="true" />;
  return <DrillView entry={entry} drill={drill} />;
}

function DrillView({ entry, drill }: { entry: InterviewEntry; drill: InterviewDrill }) {
  const wide = useWideLayout();
  const [tab, setTab] = useState<DrillTab>('problem');
  const storageKey = interviewKey(drill.slug);
  const done = useStore((s) => isInterviewDone(s.progress, drill.slug));
  const navigate = useNavigate();
  const lesson = drill.lesson ? getInterviewItem(drill.lesson) : undefined;
  const lessonHref = lesson?.ready ? `/interview/learn/${lesson.slug}` : undefined;

  const panel = (id: DrillTab): HTMLAttributes<HTMLDivElement> =>
    wide
      ? { role: 'region', 'aria-label': id === 'problem' ? 'Problem' : 'Work' }
      : { role: 'tabpanel', id: tabPanelId(PREFIX, id), 'aria-labelledby': tabId(PREFIX, id) };
  const hide = (id: DrillTab) => (tab === id ? '' : 'max-lg:hidden');
  // UI workspaces need room for the file tabs and the preview, so they take about 60 percent.
  const cols =
    drill.workspace.kind === 'ui'
      ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'
      : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]';

  return (
    <div className="min-h-dvh lg:flex lg:h-dvh lg:min-h-[640px] lg:flex-col">
      <PracticeHeader current="interview" />
      <DrillNav entry={entry} />
      <main
        className={`mx-auto flex w-full max-w-[1920px] flex-col gap-3 px-4 pt-4 pb-10 sm:px-6 lg:grid lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:gap-8 lg:pt-5 lg:pb-5 ${cols}`}
        data-testid="drill-page"
      >
        <Tabs<DrillTab> tabs={TABS} value={tab} onChange={setTab} idPrefix={PREFIX} label="Pane" className="lg:hidden" />
        <div {...panel('problem')} className={`min-w-0 lg:-m-2 lg:min-h-0 lg:overflow-y-auto lg:p-2 lg:pr-4 ${hide('problem')}`}>
          <div className="mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone={difficultyTone[drill.difficulty]}>{drill.difficulty}</Chip>
              <Chip tone="violet">{kindLabel[drill.workspace.kind]}</Chip>
              <Chip tone="cyan">{drill.minutes} min</Chip>
              <Chip>{drill.topic}</Chip>
            </div>
            <h1 className="mt-3 font-display text-xl leading-tight font-semibold sm:text-2xl">{drill.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <DoneMark done={done} />
              {lessonHref && (
                <Button3D variant="secondary" size="sm" href={lessonHref} onClick={clientNav(navigate, lessonHref)}>
                  Read the lesson
                </Button3D>
              )}
            </div>
          </div>
          <ProblemCard problem={drill.problem} />
          {!wide && (
            <div className="mt-4">
              <Button3D variant="primary" size="md" onClick={() => {
                  setTab('work');
                  window.scrollTo({ top: 0 });
                }}
              >
                Start working
              </Button3D>
            </div>
          )}
        </div>
        <div {...panel('work')} className={`min-w-0 lg:-m-2 lg:min-h-0 lg:overflow-y-auto lg:p-2 lg:pr-3 ${hide('work')}`}>
          <WorkspaceView workspace={drill.workspace} storageKey={storageKey} title={drill.title} problem={drill.problem} selfCheck={drill.selfCheck} />
        </div>
      </main>
    </div>
  );
}

/** Back to the hub, position in the module, and the nearest ready drills either side. */
function DrillNav({ entry }: { entry: InterviewEntry }) {
  const prev = neighbourDrill(entry.slug, -1);
  const next = neighbourDrill(entry.slug, 1);
  const link = 'inline-flex h-8 items-center border-2 border-line bg-bg-1 px-3 font-label text-xs tracking-[0.12em] text-cyan uppercase hover:border-cyan max-lg:h-10';
  const off = 'inline-flex h-8 items-center border-2 border-line px-3 font-label text-xs tracking-[0.12em] text-text-dim uppercase max-lg:h-10';
  return (
    <nav aria-label="Questions" className="border-b-2 border-line">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
        <Link to="/interview" className="text-sm text-cyan underline-offset-4 hover:underline max-lg:inline-flex max-lg:min-h-10 max-lg:items-center">
          ‹ All interview questions
        </Link>
        <p className="text-sm text-text-dim max-sm:hidden">
          {entry.moduleTitle} <span aria-hidden="true" className="px-1 text-line-bright">/</span> question {entry.n} of {entry.of}
        </p>
        <div className="ml-auto flex gap-2">
          {prev ? (
            <Link to={`/interview/drill/${prev.slug}`} className={link} aria-label={`Previous question: ${prev.title}`}>
              ‹ Prev
            </Link>
          ) : (
            <span className={off} aria-disabled="true">
              ‹ Prev
            </span>
          )}
          {next ? (
            <Link to={`/interview/drill/${next.slug}`} className={link} aria-label={`Next question: ${next.title}`}>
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
