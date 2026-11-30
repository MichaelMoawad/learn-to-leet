import type { Solved } from './progress';

const MARKS = [
  { id: 'python', short: 'PY', name: 'Python' },
  { id: 'typescript', short: 'JS', name: 'JS / TS' },
] as const;

/** Two small tags that light green per language solved. */
export function SolvedMarks({ solved }: { solved: Solved }) {
  const names = MARKS.filter((m) => solved[m.id]).map((m) => m.name);
  return (
    <span className="flex gap-1" data-testid="solved-marks">
      <span className="sr-only">{names.length ? `Solved in ${names.join(' and ')}` : 'Not solved yet'}</span>
      {MARKS.map((m) => (
        <span
          key={m.id}
          aria-hidden="true"
          title={`${m.name}: ${solved[m.id] ? 'solved' : 'not solved'}`}
          className={`inline-flex h-6 w-8 items-center justify-center border-2 font-label text-[10px] tracking-[0.12em] ${
            solved[m.id] ? 'border-green-deep bg-green/10 text-green' : 'border-line text-text-dim'
          }`}
        >
          {m.short}
        </span>
      ))}
    </span>
  );
}

export default SolvedMarks;
