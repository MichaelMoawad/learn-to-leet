import { Link, useLocation } from 'react-router';

const SECTIONS = [
  { id: 'lessons', label: 'Lessons', to: '/' },
  { id: 'practice', label: 'Practice', to: '/practice' },
  { id: 'interview', label: 'Interview', to: '/interview' },
] as const;

export type Section = (typeof SECTIONS)[number]['id'];

/**
 * Lessons / Practice / Interview switch for page headers. The current section is lit like a selected
 * tab. Below 640px the tracking and padding tighten so all three fit beside the motion toggle at 390px.
 */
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
            className={`inline-flex h-8 items-center border-2 px-1.5 font-label text-xs tracking-[0.04em] uppercase max-lg:h-10 sm:px-2.5 sm:tracking-[0.1em] ${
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
