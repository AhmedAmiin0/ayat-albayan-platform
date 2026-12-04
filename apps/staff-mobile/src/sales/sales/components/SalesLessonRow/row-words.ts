import type { SalesScheduleLesson } from '@ab/shared';

/** A running confirmed lesson shows only running; one still to confirm keeps its status too. */
export const showsStatus = (running: boolean, status: SalesScheduleLesson['status']): boolean =>
  !running || status !== 'confirmed';

/** The live word first, then the lesson's own status word when it shows. */
export const rowWords = <W>(p: { running: boolean; shown: boolean; live: W; own: W }): W[] => [
  ...(p.running ? [p.live] : []),
  ...(p.shown ? [p.own] : []),
];

/** The time column fits a 12-hour time and its suffix, growing with the font scale up to 1.3. */
export const timeWidth = (cycle: '12' | '24', fontScale: number): number =>
  (cycle === '12' ? 70 : 46) * Math.min(Math.max(fontScale, 1), 1.3);
