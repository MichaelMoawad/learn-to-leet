import { useMemo } from 'react';
import { useParams } from 'react-router';
import type { InterviewLesson } from '../content/interview-schema';
import { getInterviewItem, interviewKey, type InterviewEntry } from '../content/interview';
import { MotionRoot } from '../app/MotionRoot';
import { LessonView } from '../lesson/LessonView';
import { WorkspaceView } from '../interview/WorkspaceView';
import { interviewNav } from '../interview/course';
import { InterviewComingSoon, useInterviewItem } from '../interview/pageParts';
import NotFound from './NotFound';

/** `/interview/learn/:slug`: the LeetCode lesson page with the workspace in the right column (SPEC 10.1). */
export default function InterviewLessonPage() {
  const { slug = '' } = useParams();
  const entry = getInterviewItem(slug);
  if (!entry || entry.kind !== 'lesson') return <NotFound />;
  if (!entry.ready) return <InterviewComingSoon entry={entry} />;
  return (
    <MotionRoot>
      <Loader key={slug} entry={entry} />
    </MotionRoot>
  );
}

function Loader({ entry }: { entry: InterviewEntry }) {
  const lesson = useInterviewItem<InterviewLesson>(entry);
  if (!lesson) return <div className="min-h-dvh" aria-busy="true" />;
  return <InterviewLessonView lesson={lesson} />;
}

function InterviewLessonView({ lesson }: { lesson: InterviewLesson }) {
  const nav = useMemo(() => interviewNav(lesson), [lesson]);
  return (
    <LessonView
      lesson={lesson}
      nav={nav}
      workLabel="Work"
      work={() => (
        <WorkspaceView
          workspace={lesson.workspace}
          storageKey={interviewKey(lesson.slug)}
          title={lesson.title}
          problem={lesson.problem}
          selfCheck={lesson.selfCheck}
        />
      )}
    />
  );
}
