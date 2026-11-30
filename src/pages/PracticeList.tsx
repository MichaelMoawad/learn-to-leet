import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Difficulty } from '../content/schema';
import { PRACTICE_TOTAL, practiceCategories, practiceList, type PracticeItem } from '../content/practice';
import { useStore } from '../app/store';
import { Chip, difficultyTone } from '../ui/Chip';
import { PracticeHeader } from '../practice/PracticeHeader';
import { SolvedMarks } from '../practice/SolvedMarks';
import { isSolved, practiceSolved, type Solved } from '../practice/progress';

type DifficultyFilter = 'all' | Difficulty;
const DIFFICULTIES: { id: DifficultyFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

export default function PracticeList() {
  const progress = useStore((s) => s.progress);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [unsolvedOnly, setUnsolvedOnly] = useState(false);

  useEffect(() => {
    document.title = 'Practice | Learn to Leet';
    return () => {
      document.title = 'Learn to Leet';
    };
  }, []);

  const solved = useMemo(() => new Map(practiceList.map((p) => [p.slug, practiceSolved(progress, p)])), [progress]);
  const solvedTotal = practiceList.filter((p) => isSolved(solved.get(p.slug)!)).length;
  const ready = practiceList.filter((p) => p.ready).length;
  const shown = practiceList.filter((p) => (difficulty === 'all' || p.difficulty === difficulty) && (!unsolvedOnly || !isSolved(solved.get(p.slug)!)));

  return (
    <div className="min-h-dvh">
      <PracticeHeader />
      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-8">
        <section className="py-8 sm:py-12">
          <p className="label text-xs">Practice</p>
          <h1 className="glow-cyan mt-3 font-display text-2xl leading-none font-bold text-text sm:text-3xl">The Blind 75</h1>
          <p className="mt-4 max-w-2xl text-text-dim">
            Seventy-five classic interview problems, grouped by topic. Each one opens a sandbox with tests in Python and JS / TS.
            Problems marked Lesson also have a step-by-step walkthrough.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="font-mono text-lg text-text" data-testid="practice-solved">
              <span className="text-green">{solvedTotal}</span> / {PRACTICE_TOTAL} solved
            </p>
            <div className="h-3 w-48 border-2 border-line bg-bg-1" aria-hidden="true">
              <div className="h-full bg-green" style={{ width: `${(solvedTotal / PRACTICE_TOTAL) * 100}%` }} />
            </div>
            <p className="text-sm text-text-dim">{ready} of {PRACTICE_TOTAL} ready to try</p>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t-2 border-line pt-6" role="group" aria-label="Filters">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Difficulty">
            <span className="label text-xs text-text-dim max-sm:hidden" aria-hidden="true">
              Difficulty
            </span>
            {DIFFICULTIES.map((d) => (
              <FilterButton key={d.id} pressed={difficulty === d.id} onClick={() => setDifficulty(d.id)}>
                {d.label}
              </FilterButton>
            ))}
          </div>
          <FilterButton pressed={unsolvedOnly} onClick={() => setUnsolvedOnly((u) => !u)}>
            Unsolved only
          </FilterButton>
          <p className="text-sm text-text-dim sm:ml-auto" aria-live="polite">
            Showing {shown.length} of {PRACTICE_TOTAL}
          </p>
        </div>

        {practiceCategories.map((cat) => {
          const rows = shown.filter((p) => p.category === cat);
          if (!rows.length) return null;
          const all = practiceList.filter((p) => p.category === cat);
          const done = all.filter((p) => isSolved(solved.get(p.slug)!)).length;
          const id = `practice-${cat.toLowerCase().replace(/\s+/g, '-')}`;
          return (
            <section key={cat} aria-labelledby={id} className="pt-10">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id={id} className="font-display text-xl leading-tight font-semibold">
                  {cat}
                </h2>
                <p className="font-mono text-sm text-text-dim">
                  {done} / {all.length}
                </p>
              </div>
              <ul className="pixel-corners mt-4 border-2 border-line bg-bg-1">
                {rows.map((p) => (
                  <Row key={p.slug} item={p} solved={solved.get(p.slug)!} />
                ))}
              </ul>
            </section>
          );
        })}
        {shown.length === 0 && <p className="pt-10 text-text-dim">Nothing matches these filters. You may have solved them all.</p>}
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

function Row({ item, solved }: { item: PracticeItem; solved: Solved }) {
  const body = (
    <>
      <span className="w-18 shrink-0 font-label text-xs tracking-[0.12em] whitespace-nowrap text-text-dim uppercase">LC {item.lc}</span>
      <span className={`min-w-0 flex-1 basis-40 font-medium ${item.ready ? 'text-text group-hover:text-cyan' : 'text-text-dim'}`}>{item.title}</span>
      <span className="flex flex-wrap items-center gap-2 max-sm:pl-22">
        {item.lesson && <Chip tone="violet">Lesson</Chip>}
        <Chip tone={difficultyTone[item.difficulty]}>{item.difficulty}</Chip>
        {item.ready ? <SolvedMarks solved={solved} /> : <span className="label text-[10px] text-text-dim">Coming soon</span>}
      </span>
    </>
  );
  const cls = 'flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3';
  return (
    <li className="border-t-2 border-line first:border-t-0" data-testid="practice-row" data-ready={item.ready}>
      {item.ready ? (
        <Link to={`/practice/${item.slug}`} className={`group ${cls} hover:bg-bg-2 focus-visible:outline-offset-[-4px]`}>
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
