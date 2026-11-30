import { Link, useLocation } from 'react-router';

const SECTIONS = [
  { id: 'lessons', label: 'Lessons', to: '/' },
  { id: 'practice', label: 'Practice', to: '/practice' },
] as const;

export type Section = (typeof SECTIONS)[number]['id'];

/** Lessons / Practice switch for page headers. The current section is lit like a selected tab. */
export function SectionSwitch({ current, className = '' }: { current: Section; className?: string }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Sections" className={`flex gap-1 ${className}`}>
      {SECTIONS.map((s) => {
        const on = s.id === current;
        return (
          <Link
            key={s.id}
            to={s.to}
            aria-current={on ? (pathname === s.to ? 'page' : 'true') : undefined}
            className={`inline-flex h-8 items-center border-2 px-2 font-label text-xs tracking-[0.12em] uppercase max-lg:h-10 sm:px-3 ${
              on ? 'border-cyan bg-bg-2 text-cyan' : 'border-line bg-bg-1 text-text-dim hover:border-line-bright hover:text-text'
            }`}
          >
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default SectionSwitch;
