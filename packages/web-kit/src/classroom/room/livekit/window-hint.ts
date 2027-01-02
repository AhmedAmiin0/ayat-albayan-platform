import {
  canJoinNow,
  DEFAULT_JOIN_WINDOW,
  joinWindow,
  type JoinWindowConfig,
  type WindowLesson,
} from '@ab/schedule';
import { clockOf, localDateIn, type ClockCycle, weekdayDayMonth } from '@ab/time';
import { viewerZone } from '@ab/web-kit/lib/clock-text';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';

/**
 * When the room opens, with the day unless it is today where the reader is. Callers pass the cycle
 * they rendered with (useClock), so a format switch re-renders it.
 */
export function opensAtText(iso: string, cycle: ClockCycle, now: Date): string {
  const at = new Date(iso);
  const clock = { tz: viewerZone(), cycle, locale };
  const today = localDateIn(at, clock.tz) === localDateIn(now, clock.tz);
  const words = today ? t.classroom.opensAt : t.classroom.opensOn;
  return words.replace('{day}', weekdayDayMonth(at, clock)).replace('{time}', clockOf(at, clock));
}

export interface JoinHint {
  canJoin: boolean;
  /** Why it is disabled; null when open. */
  hint: string | null;
}

/** The join rule shared by every button: 15 min before to 2 h after by default. */
export function joinHint(
  lesson: WindowLesson,
  now: Date,
  opts: { win?: JoinWindowConfig; cycle: ClockCycle },
): JoinHint {
  const win = opts.win ?? DEFAULT_JOIN_WINDOW;
  if (canJoinNow(lesson, now, win)) return { canJoin: true, hint: null };
  const w = joinWindow(lesson, now, win);
  return {
    canJoin: false,
    hint: w.state === 'early' ? opensAtText(w.opens_at, opts.cycle, now) : t.classroom.closedHint,
  };
}
