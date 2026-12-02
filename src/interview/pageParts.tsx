// Small pieces shared by the interview hub, lesson and drill pages.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { InterviewItem } from '../content/interview-schema';
import { loadInterviewItem, type InterviewEntry } from '../content/interview';
import { clientNav } from '../app/nav';
import { Button3D } from '../ui/Button3D';
import { Panel } from '../ui/Panel';

export function useDocTitle(title: string) {
  useEffect(() => {
    document.title = title;
    return () => {
      document.title = 'Learn to Leet';
    };
  }, [title]);
}

/** Loads one interview file; null while its chunk is on the way. */
export function useInterviewItem<T extends InterviewItem>(entry: InterviewEntry): T | null {
  const [item, setItem] = useState<{ slug: string; value: T } | null>(null);
  useEffect(() => {
    let live = true;
    void loadInterviewItem(entry.slug, entry.kind).then((v) => live && v && setItem({ slug: entry.slug, value: v as T }));
    return () => {
      live = false;
    };
  }, [entry.slug, entry.kind]);
  return item && item.slug === entry.slug ? item.value : null;
}

/** A manifest item without a file yet. */
export function InterviewComingSoon({ entry }: { entry: InterviewEntry }) {
  const navigate = useNavigate();
  useDocTitle(`${entry.title} | Interview | Learn to Leet`);
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-16">
      <Panel className="p-6">
        <p className="label text-xs">Coming soon</p>
        <h1 className="mt-3 font-display text-xl font-semibold">{entry.title}</h1>
        <p className="mt-3 text-text-dim">
          This {entry.kind === 'lesson' ? 'lesson' : 'question'} is still being written. Others in {entry.moduleTitle} are ready to try.
        </p>
        <div className="mt-6">
          <Button3D href="/interview" onClick={clientNav(navigate, '/interview')}>
            All interview questions
          </Button3D>
        </div>
      </Panel>
    </main>
  );
}

/** Green when done, dim otherwise. One mark, since interview items have no language. */
export function DoneMark({ done }: { done: boolean }) {
  return (
    <span
      data-testid="done-mark"
      data-done={done}
      className={`inline-flex h-6 items-center border-2 px-2 font-label text-[10px] tracking-[0.12em] uppercase ${
        done ? 'border-green-deep bg-green/10 text-green' : 'border-line text-text-dim'
      }`}
    >
      {done ? 'Done' : 'To do'}
    </span>
  );
}
