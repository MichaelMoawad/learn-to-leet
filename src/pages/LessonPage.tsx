import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { allLessonSlugs, getLesson } from '../content';
import type { Lesson } from '../content/schema';
import { leetcodeNav, lessonTitle } from '../app/course';
import { LessonView } from '../lesson/LessonView';
import { Sandbox } from '../sandbox/Sandbox';
import { Button3D } from '../ui/Button3D';
import { Panel } from '../ui/Panel';
import { clientNav } from '../app/nav';
import NotFound from './NotFound';
import { MotionRoot } from '../app/MotionRoot';

export default function LessonPage() {
  const { slug = '' } = useParams();
  const lesson = getLesson(slug);
  if (lesson)
    return (
      <MotionRoot>
        <LeetCodeLesson key={slug} lesson={lesson} />
      </MotionRoot>
    );
  if (allLessonSlugs.includes(slug)) return <ComingSoon slug={slug} />;
  return <NotFound />;
}

/** A LeetCode lesson: the sandbox fills the right column. */
function LeetCodeLesson({ lesson }: { lesson: Lesson }) {
  const nav = useMemo(() => leetcodeNav(lesson), [lesson]);
  return <LessonView lesson={lesson} nav={nav} work={({ wide, isChallenge }) => <Sandbox problem={lesson} problemButton={wide || !isChallenge} />} />;
}

function ComingSoon({ slug }: { slug: string }) {
  const navigate = useNavigate();
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-16">
      <Panel className="p-6">
        <p className="label text-xs">Coming soon</p>
        <h1 className="mt-3 font-display text-xl font-semibold">{lessonTitle(slug)}</h1>
        <p className="mt-3 text-text-dim">This lesson is still being written. The rest of the course is ready to go.</p>
        <div className="mt-6">
          <Button3D href="/" onClick={clientNav(navigate, '/')}>
            All lessons
          </Button3D>
        </div>
      </Panel>
    </main>
  );
}
