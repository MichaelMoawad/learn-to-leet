// Speaking-time estimate for story answers (SPEC 10.3). Pure, so unit tests can use it.

/** Speaking pace for the estimate, and the length a story should aim for. */
export const WORDS_PER_MINUTE = 150;
export const TARGET_SECONDS = 120;

/** Seconds it takes to say `words` out loud at 150 words a minute. */
export const speakingSeconds = (words: number) => Math.round((words / WORDS_PER_MINUTE) * 60);

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** Under 90 seconds is thin, 90 to 150 is right, past 150 starts to lose the room. */
export function lengthVerdict(sec: number): { text: string; tone: 'dim' | 'good' | 'long' } {
  if (sec === 0) return { text: 'Start with the situation in one or two sentences.', tone: 'dim' };
  if (sec < 90) return { text: 'Short so far. Most strong answers run close to 2 minutes.', tone: 'dim' };
  if (sec <= 150) return { text: 'About right for a first answer.', tone: 'good' };
  return { text: 'Long. Trim the situation and keep the actions.', tone: 'long' };
}
