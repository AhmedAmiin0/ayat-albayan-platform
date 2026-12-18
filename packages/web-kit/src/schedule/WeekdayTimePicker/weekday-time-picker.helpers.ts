import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { DayStatus } from './DayToggles/DayToggles.types';
import type { MissingInput, OpenChange } from './WeekdayTimePicker.types';

// A course takes one up to its plan's days a week (courseDaysFit): fewer days keep the lesson
// count and run over more weeks. A count with no plan (most null) picks any days.

/** Any number of days: the week has seven. */
export const ANY_DAYS = 7;

export const daysHint = (most: number | null): string =>
  most === null ? t.booking.pickDayTimes : counted(t.booking.pickUpToNDays, most);

const fewerNote = (most: number, picked: number): string | null =>
  picked < most ? t.booking.fewerDaysNote : null;

/** The fewer-days note or the days to remove; none while nothing is picked (the hint asks). */
function daysNote(most: number | null, picked: number): string | null {
  if (most === null || picked === 0) return null;
  return pickUpToProgress(t.booking, picked, most) ?? fewerNote(most, picked);
}

/** A refused tap says why first; else the days note, as a fact. */
export function dayStatus(refused: boolean, most: number | null, picked: number): DayStatus | null {
  const quiet = daysNote(most, picked);
  if (refused) return { text: counted(t.courseDays.mostReached, most ?? ANY_DAYS), tone: 'act' };
  return quiet === null ? null : { text: quiet, tone: 'quiet' };
}

const added = ({ before, after }: OpenChange): boolean => after.length > before.length;

/** A day just ticked opens for its time; unticking the open day closes it. */
export function nextOpen(change: OpenChange): number | null {
  if (added(change)) return change.weekday;
  return change.open === change.weekday ? null : change.open;
}

const untimed = (days: MissingInput['days']): boolean => days.some((day) => day.time === null);
const tooMany = ({ days, most }: MissingInput): boolean => most !== null && days.length > most;

/** What the next step still waits for, first gap first; '' once the week plan is whole. */
export function missingOf(input: MissingInput): string {
  const { days, most, blocked } = input;
  const gaps: [boolean, () => string][] = [
    [days.length === 0, () => t.booking.noDays],
    [untimed(days), () => t.booking.pickDayTimes],
    [tooMany(input), () => pickUpToProgress(t.booking, days.length, most ?? ANY_DAYS) ?? ''],
    [blocked, () => t.courseDays.status.blocked],
  ];
  return gaps.find(([gap]) => gap)?.[1]() ?? '';
}
