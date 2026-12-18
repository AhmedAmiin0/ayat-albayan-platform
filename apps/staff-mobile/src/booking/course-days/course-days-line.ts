import { pickUpToProgress } from '@ab/schedule';
import { t } from '@ab/mobile-kit';

const isFewer = (most: number, picked: number): boolean => picked >= 1 && picked < most;
const fewerNote = (most: number, picked: number): string | null =>
  isFewer(most, picked) ? t.booking.fewerDaysNote : null;

/**
 * A course's day count line (courseDaysFit): what to pick while nothing is, the days to remove
 * above `most`, and below it that the same lessons run over more weeks; null for a custom count.
 */
export function courseDaysLine(most: number | null, picked: number): string | null {
  if (most === null) return null;
  return pickUpToProgress(t.booking, picked, most) ?? fewerNote(most, picked);
}
