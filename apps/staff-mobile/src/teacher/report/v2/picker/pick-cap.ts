import { segmentsLeft, type ReportContent } from '@ab/shared';

// The form caps its parts (MAX_SEGMENTS, MAX_JUZ_PARTS) and the shared edits drop what is past
// the cap, so a sheet says how many fit before done rather than lose a pick silently.

/** The number that fits when more are picked than the form has room for; else null. */
export const overCap = (opts: { picked: number; room: number }): number | null =>
  opts.picked > opts.room ? opts.room : null;

/** Surah parts a pick may write: those left, plus the edited part's own place (index ≥ 0). */
export const surahRoom = (content: ReportContent, index: number): number =>
  segmentsLeft(content) + (index < 0 ? 0 : 1);
