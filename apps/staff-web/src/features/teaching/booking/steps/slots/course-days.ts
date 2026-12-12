import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { t } from '@ab/web-kit';

// A course takes one up to its plan's days a week (courseDaysFit): fewer days keep the lesson
// count and run over more weeks. A custom count the admin books (perWeek null) picks freely.

/** What to pick: one up to the plan's days a week, or any days for a custom count. */
export const daysHint = (perWeek: number | null): string =>
  perWeek === null ? t.booking.pickDayTimes : counted(t.booking.pickUpToNDays, perWeek);

const fewerNote = (perWeek: number, picked: number): string | null =>
  picked < perWeek ? t.booking.fewerDaysNote : null;

/** The hint above already asks while nothing is picked; the note would only repeat it. */
const nothingPicked = (picked: number): boolean => picked === 0;

/** The fewer-days note or the days to remove; null with none picked or on the plan's days. */
export const courseDaysNote = (perWeek: number | null, picked: number): string | null =>
  perWeek === null || nothingPicked(picked)
    ? null
    : (pickUpToProgress(t.booking, picked, perWeek) ?? fewerNote(perWeek, picked));
