// Timed quiz workspace (SPEC 10.3): a start panel with the set's size, time and pass mark and two
// toggles (negative marking, timer), then one question at a time with the answer and explanation
// shown straight after Check, then results with a review of every question. Scoring is in score.ts.
// Drafts: `quiz:settings` (the toggles) and `quiz:best` (the best finished run), both JSON. A run in
// progress lives in local state only. Keys during a run: 1 to 5 pick an option, Enter checks, then
// Enter again moves on.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { QuizQuestion, QuizWorkspace } from '../../content/interview-schema';
import type { WorkspaceProps } from '../workspaceProps';
import { useStore } from '../../app/store';
import { Button3D } from '../../ui/Button3D';
import { Chip } from '../../ui/Chip';
import { Markdown } from '../../ui/Markdown';
import { SectionLabel } from '../selfCheck';
import { WRONG_PENALTY, formatScore, isBetter, passes, scoreRun, type QuestionResult, type RunScore } from './score';

interface Settings {
  negative: boolean;
  timer: boolean;
}
interface Answer {
  pick: number | null;
  result: QuestionResult;
}
interface Outcome {
  answers: Answer[];
  score: RunScore;
  timedOut: boolean;
  newBest: boolean;
}

const SETTINGS_KEY = 'quiz:settings';
const BEST_KEY = 'quiz:best';
const DEFAULT_SETTINGS: Settings = { negative: false, timer: true };

function readDraft(storageKey: string, key: string): unknown {
  const raw = useStore.getState().drafts[storageKey]?.[key];
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function readSettings(storageKey: string): Settings {
  const v = readDraft(storageKey, SETTINGS_KEY) as Partial<Settings> | undefined;
  return {
    negative: typeof v?.negative === 'boolean' ? v.negative : DEFAULT_SETTINGS.negative,
    timer: typeof v?.timer === 'boolean' ? v.timer : DEFAULT_SETTINGS.timer,
  };
}

function readBest(storageKey: string, total: number): RunScore | undefined {
  const v = readDraft(storageKey, BEST_KEY) as RunScore | undefined;
  return v && typeof v.correct === 'number' && typeof v.score === 'number' && v.total === total ? v : undefined;
}

/** Logged output, or options that read as code (operators, brackets, quotes, `a.b`), set in mono. */
const CODE_LIKE = /[=(){}[\]'"<>]|\w\.\w/;
const monoOptions = (q: QuizQuestion) => q.verify === 'logs' || q.options.every((o) => CODE_LIKE.test(o));

/** Mono option text with break points before `.name` and after `(` and `,`, so a long call such as
 * `expect(screen.queryAllByRole('button')).toBeNull()` wraps between tokens on a phone instead of
 * mid-word. overflow-wrap: anywhere stays the last resort for a token that still does not fit. */
function CodeText({ text }: { text: string }) {
  const parts = text.split(/(?<=[(,])|(?=\.[A-Za-z_$])/);
  return parts.map((p, i) => (
    <span key={i}>
      {i > 0 && <wbr />}
      {p}
    </span>
  ));
}
const optionText = (text: string, mono: boolean) => (mono ? <CodeText text={text} /> : text);

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export default function QuizWorkspaceView({ workspace, storageKey, onSolved }: WorkspaceProps<QuizWorkspace>) {
  const setDraft = useStore((s) => s.setDraft);
  const total = workspace.questions.length;
  const [settings, setSettings] = useState<Settings>(() => readSettings(storageKey));
  const [best, setBest] = useState<RunScore | undefined>(() => readBest(storageKey, total));
  const [phase, setPhase] = useState<'start' | 'run' | 'results'>('start');
  const [runId, setRunId] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [announce, setAnnounce] = useState('');

  const changeSettings = (next: Settings) => {
    setSettings(next);
    setDraft(storageKey, SETTINGS_KEY, JSON.stringify(next));
  };

  const start = () => {
    setAnnounce('');
    setOutcome(null);
    setRunId((n) => n + 1);
    setPhase('run');
  };

  const finish = (answers: (Answer | undefined)[], timedOut: boolean) => {
    const full = workspace.questions.map((_, i) => answers[i] ?? { pick: null, result: 'skipped' as const });
    const score = scoreRun(
      full.map((a) => a.result),
      settings.negative,
    );
    const newBest = isBetter(score, best);
    if (newBest) {
      setBest(score);
      setDraft(storageKey, BEST_KEY, JSON.stringify(score));
    }
    setOutcome({ answers: full, score, timedOut, newBest });
    setPhase('results');
    setAnnounce(timedOut ? 'Time is up. Unanswered questions count as skipped.' : '');
    if (passes(score, workspace.passPercent)) onSolved();
  };

  return (
    <div className="grid min-w-0 gap-6" data-testid="quiz-workspace">
      {phase === 'start' && <StartPanel workspace={workspace} settings={settings} onChange={changeSettings} best={best} onStart={start} />}
      {phase === 'run' && (
        <QuizRun key={runId} workspace={workspace} settings={settings} onFinish={finish} onAnnounce={setAnnounce} />
      )}
      {phase === 'results' && outcome && (
        <Results workspace={workspace} outcome={outcome} onRetry={start} onBack={() => setPhase('start')} />
      )}
      <p className="sr-only" aria-live="polite" data-testid="quiz-announce">
        {announce}
      </p>
    </div>
  );
}

// ---------- start ----------

function StartPanel({
  workspace,
  settings,
  onChange,
  best,
  onStart,
}: {
  workspace: QuizWorkspace;
  settings: Settings;
  onChange(s: Settings): void;
  best?: RunScore;
  onStart(): void;
}) {
  const total = workspace.questions.length;
  return (
    <section aria-label="Start the quiz" className="pixel-corners grid gap-4 border-2 border-line bg-bg-1 p-4" data-testid="quiz-start">
      <SectionLabel>Timed quiz</SectionLabel>
      <dl className="grid grid-cols-3 gap-2">
        <Fact term="Questions" value={String(total)} />
        <Fact term="Minutes" value={String(workspace.minutes)} />
        <Fact term="To pass" value={`${workspace.passPercent}%`} />
      </dl>
      <p className="text-sm text-text-dim">
        One question at a time. Check shows the answer and why at once. Stuck? Skip it: a skip never costs you anything.
      </p>
      <div className="grid gap-2">
        <Toggle
          label="Negative marking"
          detail={`Correct +1, wrong minus ${WRONG_PENALTY}, skipped 0. Guessing stops paying, as in many real tests.`}
          checked={settings.negative}
          onChange={(negative) => onChange({ ...settings, negative })}
        />
        <Toggle
          label="Timer"
          detail={
            settings.timer
              ? `${workspace.minutes} minutes for the whole set. When time runs out, unanswered questions count as skipped.`
              : 'No clock. Take as long as you like.'
          }
          checked={settings.timer}
          onChange={(timer) => onChange({ ...settings, timer })}
        />
      </div>
      {best && (
        <p className="font-mono text-sm text-text" data-testid="quiz-best">
          Best so far: <span className="text-green">{best.correct}</span> / {best.total} correct ({best.percent}%)
          {best.negative && <span className="text-text-dim">, score {formatScore(best.score)} with negative marking</span>}
        </p>
      )}
      <div>
        <Button3D variant="primary" size="md" onClick={onStart} data-testid="quiz-start-button">
          Start the quiz
        </Button3D>
      </div>
    </section>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="min-w-0 border-2 border-line bg-bg-0 px-3 py-2">
      <dt className="label text-[10px] text-text-dim">{term}</dt>
      <dd className="mt-1 font-mono text-lg leading-none text-text">{value}</dd>
    </div>
  );
}

function Toggle({ label, detail, checked, onChange }: { label: string; detail: string; checked: boolean; onChange(on: boolean): void }) {
  const id = useId();
  return (
    <label
      className={`flex min-h-10 cursor-pointer items-start gap-3 border-2 px-3 py-2 text-sm ${checked ? 'border-green-deep bg-green/5' : 'border-line bg-bg-0 hover:border-line-bright'}`}
    >
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        aria-describedby={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-[var(--color-green)]"
      />
      <span className="min-w-0">
        <span className="flex flex-wrap items-baseline gap-x-2 font-display font-semibold text-text">
          {label}
          <span className={`font-label text-[10px] tracking-[0.12em] uppercase ${checked ? 'text-green' : 'text-text-dim'}`} aria-hidden="true">
            {checked ? 'On' : 'Off'}
          </span>
        </span>
        <span id={id} className="mt-0.5 block text-text-dim">
          {detail}
        </span>
      </span>
    </label>
  );
}

// ---------- a run ----------

const isTypingTarget = (t: EventTarget | null) =>
  t instanceof Element && !!t.closest('textarea, select, .cm-editor, [contenteditable]:not([contenteditable="false"]), input:not([type="radio"])');

function QuizRun({
  workspace,
  settings,
  onFinish,
  onAnnounce,
}: {
  workspace: QuizWorkspace;
  settings: Settings;
  onFinish(answers: (Answer | undefined)[], timedOut: boolean): void;
  onAnnounce(text: string): void;
}) {
  const { questions } = workspace;
  const [answers, setAnswers] = useState<(Answer | undefined)[]>(() => questions.map(() => undefined));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(workspace.minutes * 60_000);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const finished = useRef(false);
  const questionRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLFieldSetElement>(null);
  const name = useId();

  const q = questions[index];
  const answer = answers[index];
  const checked = answer !== undefined;
  const last = index === questions.length - 1;

  // The parent's callback changes every render; the clock must not restart because of it.
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const end = useCallback((final: (Answer | undefined)[], timedOut: boolean) => {
    if (finished.current) return;
    finished.current = true;
    onFinishRef.current(final, timedOut);
  }, []);

  // The clock: a deadline set once, read every 250ms. Only the last minute and time up are announced.
  useEffect(() => {
    if (!settings.timer) return;
    const deadline = Date.now() + workspace.minutes * 60_000;
    let warned = false;
    const id = setInterval(() => {
      const ms = deadline - Date.now();
      setLeft(Math.max(0, ms));
      if (!warned && ms <= 60_000 && ms > 0) {
        warned = true;
        onAnnounce('1 minute left.');
      }
      if (ms <= 0) {
        clearInterval(id);
        end(answersRef.current, true);
      }
    }, 250);
    return () => clearInterval(id);
  }, [settings.timer, workspace.minutes, onAnnounce, end]);

  // A new question takes focus so screen readers read it and keys act on it.
  useEffect(() => {
    const el = questionRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  }, [index]);

  // After Check, focus moves to Next, so Enter (a native button press) moves on.
  useEffect(() => {
    if (checked) actionsRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, [checked]);

  const check = useCallback(() => {
    if (picked === null || checked) return;
    const next = answers.slice();
    next[index] = { pick: picked, result: picked === q.answer ? 'right' : 'wrong' };
    setAnswers(next);
  }, [answers, checked, index, picked, q.answer]);

  const advance = useCallback(
    (from: (Answer | undefined)[]) => {
      if (last) end(from, false);
      else {
        setIndex((i) => i + 1);
        setPicked(null);
      }
    },
    [end, last],
  );

  const skip = useCallback(() => {
    if (checked) return;
    const next = answers.slice();
    next[index] = { pick: null, result: 'skipped' };
    setAnswers(next);
    advance(next);
  }, [advance, answers, checked, index]);

  const pick = useCallback(
    (i: number) => {
      if (checked || i < 0 || i >= q.options.length) return;
      setPicked(i);
      // Keep focus with the selection when it is already in the group.
      const group = optionsRef.current;
      if (group?.contains(document.activeElement)) group.querySelectorAll<HTMLInputElement>('input[type="radio"]')[i]?.focus();
    },
    [checked, q.options.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
      if (/^[1-9]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (!checked && i < q.options.length) {
          e.preventDefault();
          pick(i);
        }
        return;
      }
      if (e.key !== 'Enter' || e.shiftKey) return;
      // A focused button or link handles Enter itself.
      if (e.target instanceof Element && e.target.closest('button, a, summary')) return;
      if (checked) {
        e.preventDefault();
        advance(answersRef.current);
      } else if (picked !== null) {
        e.preventDefault();
        check();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, check, checked, pick, picked, q.options.length]);

  const shownPick = checked ? answer.pick : picked;
  const mono = monoOptions(q) ? 'font-mono text-[13px] [font-variant-ligatures:none]' : '';
  const right = answer?.result === 'right';
  const lowTime = settings.timer && left <= 60_000;

  return (
    <section aria-label="Quiz" className="pixel-corners grid min-w-0 gap-4 border-2 border-line bg-bg-1 p-4" data-testid="quiz-run">
      <div className="grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="font-mono text-sm text-text" data-testid="quiz-progress">
            <span className="sr-only">Question </span>
            <span className="text-cyan">{index + 1}</span> / {questions.length}
          </p>
          {settings.timer ? (
            <p
              role="timer"
              aria-live="off"
              aria-label={`${clock(left)} left`}
              className={`font-mono text-lg leading-none tabular-nums ${lowTime ? 'text-amber' : 'text-text'}`}
              data-testid="quiz-clock"
            >
              {clock(left)}
            </p>
          ) : (
            <p className="label text-[10px] text-text-dim">Untimed</p>
          )}
        </div>
        <ol className="flex gap-1" aria-hidden="true">
          {questions.map((_, i) => {
            const r = answers[i]?.result;
            const tone =
              r === 'right'
                ? 'border-green-deep bg-green'
                : r === 'wrong'
                  ? 'border-red-deep bg-red'
                  : r === 'skipped'
                    ? 'border-line-bright bg-bg-0'
                    : i === index
                      ? 'border-magenta-deep bg-magenta'
                      : 'border-line bg-bg-2';
            return <li key={i} className={`h-2 flex-1 border-2 ${tone}`} />;
          })}
        </ol>
      </div>

      <div ref={questionRef} tabIndex={-1} className="grid min-w-0 gap-3 focus:outline-none" data-testid="quiz-question">
        <Markdown paragraphs={q.question} className="text-base text-text" />
        {q.code && <CodeBlock code={q.code} />}
      </div>

      <fieldset ref={optionsRef} className="grid min-w-0 gap-2">
        <legend className="sr-only">Your answer</legend>
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answer;
          const isPicked = i === shownPick;
          const tone = !checked
            ? isPicked
              ? 'border-cyan bg-bg-2 text-text'
              : 'border-line bg-bg-0 text-text hover:border-line-bright'
            : isAnswer
              ? 'border-green-deep bg-green/10 text-green'
              : isPicked
                ? 'border-red-deep bg-red/10 text-red'
                : 'border-line bg-bg-0 text-text-dim';
          return (
            <label
              key={i}
              className={`relative flex min-h-10 items-start gap-3 border-2 px-3 py-2 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-magenta ${checked ? 'cursor-default' : 'cursor-pointer'} ${tone}`}
            >
              <input
                type="radio"
                name={name}
                value={i}
                checked={isPicked}
                disabled={checked}
                onChange={() => pick(i)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`mt-px flex size-5 shrink-0 items-center justify-center border-2 font-label text-[10px] leading-none ${isPicked || (checked && isAnswer) ? 'border-current' : 'border-line'}`}
              >
                {checked && isAnswer ? '✓' : checked && isPicked ? '✕' : i + 1}
              </span>
              <span className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${mono}`}>{optionText(opt, !!mono)}</span>
              {checked && isAnswer && <span className="sr-only">(the answer)</span>}
              {checked && isPicked && !isAnswer && <span className="sr-only">(your answer)</span>}
            </label>
          );
        })}
      </fieldset>

      <div aria-live="polite">
        {checked && (
          <div className="border-t-2 border-line pt-3 text-sm" data-testid="quiz-feedback">
            <p className={`font-label text-xs tracking-[0.12em] uppercase ${right ? 'text-green' : 'text-amber'}`}>
              {right ? 'Right' : `Not quite, the answer is ${q.answer + 1}`}
              {!right && settings.negative && <span className="text-text-dim"> (minus {WRONG_PENALTY})</span>}
            </p>
            <Markdown paragraphs={q.explain} className="mt-2 text-text-dim" />
          </div>
        )}
      </div>

      <div ref={actionsRef} className="flex flex-wrap items-center gap-3">
        {checked ? (
          <Button3D variant="primary" size="md" onClick={() => advance(answersRef.current)}>
            {last ? 'See results' : 'Next'}
          </Button3D>
        ) : (
          <>
            <Button3D variant="primary" size="md" onClick={check} disabled={picked === null}>
              Check
            </Button3D>
            <Button3D variant="ghost" size="md" onClick={skip}>
              Skip
            </Button3D>
          </>
        )}
        <p className="text-xs text-text-dim max-lg:hidden">
          Keys: 1 to {q.options.length} pick, Enter {checked ? 'moves on' : 'checks'}.
        </p>
      </div>
    </section>
  );
}

/** As lesson quizzes show code: one block that scrolls sideways inside itself on a narrow screen. */
function CodeBlock({ code }: { code: string }) {
  return (
    <pre tabIndex={0} aria-label="Code" className="max-w-full overflow-x-auto border-2 border-line bg-bg-0 p-3 font-mono text-xs leading-[1.6] text-text">
      <code>{code}</code>
    </pre>
  );
}

// ---------- results ----------

function Results({ workspace, outcome, onRetry, onBack }: { workspace: QuizWorkspace; outcome: Outcome; onRetry(): void; onBack(): void }) {
  const { score, answers, timedOut, newBest } = outcome;
  const passed = passes(score, workspace.passPercent);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <section aria-labelledby="quiz-results-heading" className="grid min-w-0 gap-5" data-testid="quiz-results">
      <div className="pixel-corners grid gap-4 border-2 border-line bg-bg-1 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="quiz-results-heading" ref={headingRef} tabIndex={-1} className="label text-xs focus:outline-none">
            Results
          </h2>
          {newBest && <Chip tone="green">New best</Chip>}
        </div>
        <div className="grid gap-1">
          <p className="font-display text-xl leading-tight font-semibold" data-testid="quiz-verdict">
            <span className={passed ? 'text-green' : 'text-amber'}>{passed ? 'Passed.' : 'Not yet.'}</span>{' '}
            <span className="text-text">
              {score.correct} of {score.total} correct, {score.percent}%.
            </span>
          </p>
          <p className="text-sm text-text-dim">
            The pass mark is {workspace.passPercent}% of questions right{passed ? '.' : `: ${Math.ceil((workspace.passPercent * score.total) / 100)} of ${score.total}.`}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="quiz-stats">
          <Fact term="Correct" value={String(score.correct)} />
          <Fact term="Wrong" value={String(score.wrong)} />
          <Fact term="Skipped" value={String(score.skipped)} />
          <Fact term="Score" value={`${formatScore(score.score)} / ${score.total}`} />
        </dl>
        <p className="text-sm text-text-dim">
          {score.negative
            ? `Negative marking was on: +1 right, minus ${WRONG_PENALTY} wrong, 0 skipped. Passing counts right answers only.`
            : 'One point per right answer. Turn on negative marking to practise not guessing.'}
          {timedOut && ' Time ran out, so every unanswered question counts as skipped.'}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button3D variant="primary" size="md" onClick={onRetry}>
            Try again
          </Button3D>
          <Button3D variant="ghost" size="md" onClick={onBack}>
            Change settings
          </Button3D>
        </div>
      </div>

      <section aria-label="Review" className="grid min-w-0 gap-3">
        <SectionLabel>Review every question</SectionLabel>
        <ol className="grid min-w-0 gap-3" data-testid="quiz-review">
          {workspace.questions.map((q, i) => (
            <ReviewItem key={i} n={i + 1} q={q} answer={answers[i]} />
          ))}
        </ol>
      </section>
    </section>
  );
}

function ReviewItem({ n, q, answer }: { n: number; q: QuizQuestion; answer: Answer }) {
  const tone = answer.result === 'right' ? 'green' : answer.result === 'wrong' ? 'red' : 'dim';
  const label = answer.result === 'right' ? 'Right' : answer.result === 'wrong' ? 'Wrong' : 'Skipped';
  const mono = monoOptions(q) ? 'font-mono text-[13px] [font-variant-ligatures:none]' : '';
  return (
    <li className="pixel-corners grid min-w-0 gap-3 border-2 border-line bg-bg-1 p-4" data-testid="quiz-review-item" data-result={answer.result}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-label text-xs text-text-dim">Q{n}</span>
        <Chip tone={tone}>{label}</Chip>
      </div>
      <Markdown paragraphs={q.question} className="text-sm text-text" />
      {q.code && <CodeBlock code={q.code} />}
      <dl className="grid gap-1.5 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-text-dim">Your answer:</dt>
          <dd className={`min-w-0 [overflow-wrap:anywhere] ${answer.result === 'right' ? 'text-green' : answer.result === 'wrong' ? 'text-red' : 'text-text-dim'} ${answer.pick !== null ? mono : ''}`}>
            {answer.pick === null ? 'Skipped' : optionText(q.options[answer.pick], !!mono)}
          </dd>
        </div>
        {answer.result !== 'right' && (
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-text-dim">Answer:</dt>
            <dd className={`min-w-0 text-green [overflow-wrap:anywhere] ${mono}`}>{optionText(q.options[q.answer], !!mono)}</dd>
          </div>
        )}
      </dl>
      <Markdown paragraphs={q.explain} className="text-sm text-text-dim" />
    </li>
  );
}
