import { Link } from 'react-router';
import { SectionSwitch, type Section } from '../ui/SectionSwitch';
import { MotionToggle } from '../lesson/MotionToggle';

/** Header for the practice and interview pages, in the lesson header's style. */
export function PracticeHeader({ current = 'practice' }: { current?: Section }) {
  return (
    <header className="border-b-2 border-line bg-bg-0/90">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link to="/" className="glow-cyan font-display text-base leading-none font-bold whitespace-nowrap text-text max-lg:inline-flex max-lg:min-h-10 max-lg:items-center sm:text-lg">
          Learn to Leet
        </Link>
        <SectionSwitch current={current} className="max-sm:order-last max-sm:w-full" />
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <MotionToggle />
        </div>
      </div>
    </header>
  );
}

export default PracticeHeader;
