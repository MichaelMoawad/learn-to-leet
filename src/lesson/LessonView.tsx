import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useStore } from '../app/store';
import { LessonHeader } from './LessonHeader';
import { StepText } from './StepText';
import { LessonPane, type PaneTab } from './LessonPane';
import { StepperBar } from './StepperBar';
import { CourseDrawer } from './CourseDrawer';
import { isEditableTarget, stepFromSearch } from './keys';
import type { CourseNav, LessonLike } from './courseNav';

/**
 * A stepped lesson page: header, text rail, visual and the right column (SPEC 1, page layout).
 * LeetCode lessons put the sandbox in the right column; interview lessons put their workspace there
 * (SPEC 10.1). `nav` says which course the lesson belongs to.
 */
export function LessonView({
  lesson,
  nav,
  work,
  workLabel,
}: {
  lesson: LessonLike;
  nav: CourseNav;
  work(opts: { wide: boolean; isChallenge: boolean }): ReactNode;
  workLabel?: string;
}) {
  const navigate = useNavigate();
  const count = lesson.steps.length;
  const challengeIndex = lesson.steps.findIndex((s) => s.kind === 'challenge');
  const key = nav.storageKey;

  const [index, setIndex] = useState(() => {
    const fromUrl = stepFromSearch(window.location.search, count);
    if (fromUrl !== null) return fromUrl;
    const stored = useStore.getState().progress[key]?.step ?? 1;
    return Math.min(Math.max(stored, 1), count) - 1;
  });
  const [tab, setTab] = useState<PaneTab>(() => (index === challengeIndex ? 'code' : 'visual'));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const titleFocus = useRef(false);
  const textRef = useRef<HTMLDivElement>(null);

  const setStep = useStore((s) => s.setStep);
  const markCompleted = useStore((s) => s.markCompleted);

  const indexRef = useRef(index);
  indexRef.current = index;
  const go = useCallback(
    (next: number, focusTitle = false) => {
      const prev = indexRef.current;
      if (next < 0 || next >= count || next === prev) return;
      if (next === challengeIndex) setTab('code');
      else if (prev === challengeIndex) setTab('visual');
      titleFocus.current = focusTitle;
      setIndex(next);
    },
    [count, challengeIndex],
  );

  // Persist, sync ?step=N and react to arriving on the recap.
  useEffect(() => {
    setStep(key, index + 1);
    if (lesson.steps[index].kind === 'recap') markCompleted(key);
    const url = new URL(window.location.href);
    url.searchParams.set('step', String(index + 1));
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [index, lesson, key, setStep, markCompleted]);

  // Each step starts at the top of its text (the page on phones, the text rail on desktop).
  // Focus moves to the title only for segment clicks.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.scrollY > 0) window.scrollTo({ top: 0 });
    if (textRef.current) textRef.current.scrollTop = 0;
    if (titleFocus.current) document.getElementById('step-title')?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    document.title = nav.docTitle;
    return () => {
      document.title = 'Learn to Leet';
    };
  }, [nav.docTitle]);

  // Left and Right change step, unless focus is in the editor or another text field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (drawerOpen || isEditableTarget(e.target) || isEditableTarget(document.activeElement)) return;
      e.preventDefault();
      go(indexRef.current + (e.key === 'ArrowRight' ? 1 : -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, drawerOpen]);

  const onLast = () => navigate(nav.next ? nav.next.path : nav.home.path);
  const labels = useMemo(() => lesson.steps.map((s) => s.title), [lesson]);

  return (
    <div className="min-h-dvh pb-32 lg:flex lg:h-dvh lg:min-h-[640px] lg:flex-col lg:pb-0">
      <LessonHeader lesson={lesson} nav={nav} onOpenCourse={() => setDrawerOpen(true)} />
      <LessonPane
        lesson={lesson}
        index={index}
        tab={tab}
        onTab={setTab}
        text={<StepText lesson={lesson} index={index} next={nav.next} />}
        textRef={textRef}
        work={work}
        workLabel={workLabel}
      />
      <StepperBar labels={labels} index={index} onGo={(i) => go(i, true)} lastLabel={nav.next ? 'Next lesson' : nav.home.label} onLast={onLast} />
      <CourseDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} current={lesson.slug} outline={nav.outline} />
    </div>
  );
}

export default LessonView;
