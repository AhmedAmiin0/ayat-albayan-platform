import { addCalendarDays, formatRunningHead, RIYADH_TZ, wallToUtc } from '@ab/time';
import { t, locale } from '@ab/mobile-kit';
import { localDate } from '@/core/lib/time/local-date';

/**
 * paid_at for the day picked `daysAgo` back on the Riyadh calendar (no typed dates, rule 6):
 * today is now; an earlier day is its 12:00 in Riyadh (09:00Z, Riyadh has no DST), the same day in
 * Cairo too. Never ahead of now, so the API's paid_at_future check cannot fire.
 */
export function paidAtFor(now: Date, daysAgo: number): Date {
  if (daysAgo <= 0) return now;
  // academy day (docs/34 b): a payment is booked on an academy day.
  const day = addCalendarDays(localDate(now, RIYADH_TZ), -daysAgo);
  return wallToUtc(day, 12 * 60, RIYADH_TZ);
}

function nearDay(daysAgo: number): string | null {
  if (daysAgo <= 0) return t.mobile.today;
  return daysAgo === 1 ? t.payments.mobile.yesterday : null;
}

/** Today, yesterday, then the date alone. */
export function paidDayLabel(now: Date, daysAgo: number): string {
  const date = formatRunningHead(paidAtFor(now, daysAgo), locale).gregorian;
  const near = nearDay(daysAgo);
  return near ? `${near} · ${date}` : date;
}
