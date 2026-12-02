import type { Step } from '../content/schema';
import { LeetBubble } from '../mascot/LeetBubble';
import { Markdown } from '../ui/Markdown';
import { ProblemCard } from './ProblemCard';
import { Recap } from './Recap';
import { YoullLearn } from './YoullLearn';
import { Quiz } from './Quiz';
import type { CourseNav, LessonLike } from './courseNav';

/** The text rail: step counter, title, body, Leet, plus the step-specific extras. */
export function StepText({ lesson, index, next }: { lesson: LessonLike; index: number; next?: CourseNav['next'] }) {
  const step: Step = lesson.steps[index];
  return (
    <article aria-labelledby="step-title" className="space-y-4">
      <p className="label text-xs" aria-hidden="true">
        Step {index + 1} / {lesson.steps.length}
      </p>
      <h1 id="step-title" tabIndex={-1} className="font-display text-xl leading-tight font-semibold text-text outline-none">
        {step.title}
      </h1>
      <Markdown paragraphs={step.body} className="text-text" />
      {step.kind === 'concept' && step.quiz && <Quiz key={index} quiz={step.quiz} />}
      {step.leet && <LeetBubble pose={step.leet.pose} says={step.leet.says} />}
      {index === 0 && <YoullLearn items={lesson.youllLearn} />}
      {step.kind === 'challenge' && <ProblemCard problem={lesson.problem} />}
      {step.kind === 'recap' && <Recap lesson={lesson} step={step} next={next} />}
    </article>
  );
}

export default StepText;
