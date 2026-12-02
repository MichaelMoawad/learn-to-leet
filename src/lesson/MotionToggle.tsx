import { useStore } from '../app/store';
import { nextMotionPref, useReducedMotion } from '../app/useReducedMotion';

const label = { auto: 'Auto', reduced: 'Reduced', full: 'Full' } as const;

/** Cycles prefs.motion: auto, reduced, full. */
export function MotionToggle() {
  const pref = useStore((s) => s.prefs.motion);
  const setMotion = useStore((s) => s.setMotion);
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      onClick={() => setMotion(nextMotionPref[pref])}
      title={`Motion: ${label[pref]}${pref === 'auto' ? (reduced ? ' (reduced by your system)' : ' (follows your system)') : ''}. Click to change.`}
      aria-label={`Motion: ${label[pref]}. Change motion setting`}
      data-motion-pref={pref}
      className="flex h-8 shrink-0 items-center gap-[0.5em] border-2 border-line bg-bg-1 px-2 font-label text-xs tracking-[0.12em] whitespace-nowrap text-text-dim uppercase hover:border-cyan hover:text-cyan max-lg:h-10 max-sm:flex-col max-sm:items-start max-sm:justify-center max-sm:gap-0.5 max-sm:text-[10px] max-sm:leading-none max-sm:tracking-[0.08em] sm:px-3"
    >
      {/* Below 640px the label sits over the value, so the header row fits at 390px. */}
      <span>Motion</span> <span className="text-cyan">{label[pref]}</span>
    </button>
  );
}

export default MotionToggle;
