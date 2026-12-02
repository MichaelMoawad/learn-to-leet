import { useId, useState } from 'react';
import type { Quiz as QuizData } from '../content/interview-schema';
import { Markdown } from '../ui/Markdown';

/**
 * A "what happens next" check under a concept step's body (SPEC 10.2). Options are plain buttons,
 * so Tab and Enter or Space work. The first pick reveals the answer and the explanation; it never
 * gates the step. Remount it (key) per step to start fresh.
 */
export function Quiz({ quiz }: { quiz: QuizData }) {
  const [picked, setPicked] = useState<number | null>(null);
  const id = useId();
  const answered = picked !== null;
  const right = picked === quiz.answer;

  return (
    <section aria-labelledby={`${id}-q`} className="pixel-corners border-2 border-violet-deep bg-bg-1 p-4" data-testid="quiz">
      <p className="label text-xs text-violet">Quick check</p>
      <div id={`${id}-q`} className="mt-2 text-sm text-text">
        <Markdown paragraphs={quiz.question} />
      </div>
      {quiz.code && (
        <pre className="mt-3 overflow-x-auto border-2 border-line bg-bg-0 p-3 font-mono text-xs leading-[1.6] text-text">
          <code>{quiz.code}</code>
        </pre>
      )}
      <ul className="mt-3 grid gap-2" role="list">
        {quiz.options.map((opt, i) => {
          const isAnswer = i === quiz.answer;
          const isPicked = i === picked;
          const tone = !answered
            ? 'border-line bg-bg-0 text-text hover:border-cyan hover:text-cyan'
            : isAnswer
              ? 'border-green-deep bg-green/10 text-green'
              : isPicked
                ? 'border-red-deep bg-red/10 text-red'
                : 'border-line bg-bg-0 text-text-dim';
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => !answered && setPicked(i)}
                aria-pressed={isPicked}
                aria-disabled={answered && !isPicked ? true : undefined}
                className={`flex min-h-10 w-full items-start gap-3 border-2 px-3 py-2 text-left text-sm ${tone}`}
              >
                <span aria-hidden="true" className="mt-px font-label text-xs">
                  {answered && isAnswer ? '✓' : answered && isPicked ? '✕' : String.fromCharCode(65 + i)}
                </span>
                <span className="min-w-0 flex-1">
                  <Markdown paragraphs={opt} inline />
                </span>
                {answered && isAnswer && <span className="sr-only">(the answer)</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite">
        {answered && (
          <div className="mt-3 border-t-2 border-line pt-3 text-sm" data-testid="quiz-result">
            <p className={`font-label text-xs tracking-[0.12em] uppercase ${right ? 'text-green' : 'text-amber'}`}>
              {right ? 'Right' : `Not quite, it is ${String.fromCharCode(65 + quiz.answer)}`}
            </p>
            <Markdown paragraphs={quiz.explain} className="mt-2 text-text-dim" />
          </div>
        )}
      </div>
    </section>
  );
}

export default Quiz;
