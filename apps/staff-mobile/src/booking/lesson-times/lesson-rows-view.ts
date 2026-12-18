import { farRows, pastRows, picksFromRows, repeatedDays, type LessonRow } from '@ab/client-core';
import { counted } from '@ab/core';
import { courseDaysFit } from '@ab/shared';
import { pickUpToProgress } from '@ab/schedule';
import { t } from '@ab/mobile-kit';

// A past time keeps next shut because the API refuses or silently skips it; pure.

/** Most a weekly package can have: one row per weekday. */
const MAX_ROWS = 7;

interface RowsView {
  picks: string[];
  /** Each row's date error: past one week from the earliest, or a weekday an earlier row has. */
  errors: ReadonlyMap<number, string>;
  ready: boolean;
  heading: string;
  progress: string | null;
  canAdd: boolean;
  removable: boolean;
}

interface ViewAt {
  /** A course's days a week: it books one up to that many; null = a free count up to seven. */
  most: number | null;
  tz: string;
  now: Date;
}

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

const headingOf = (most: number | null): string =>
  most === null ? t.booking.pickDayTimes : counted(t.booking.pickUpToNDays, most);

/** The heading already asks for the days, so the line waits for a first pick. */
const progressOf = (most: number | null, picked: number): string | null =>
  picked > 0 ? courseDaysLine(most, picked) : null;

const isTouched = (row: LessonRow): boolean => row.date !== '' || row.time !== '';

/** A course leaves an untouched row out (fewer days); a free count fills every row. */
const rowsToFill = (rows: readonly LessonRow[], most: number | null): readonly LessonRow[] =>
  most === null ? rows : rows.filter(isTouched);

/** Every row to fill is filled, none repeated, far or past, and the count fits. */
const isReady = (p: { rows: readonly LessonRow[]; picks: string[]; blocked: number[] }): boolean =>
  p.picks.length > 0 && p.picks.length === p.rows.length && p.blocked.length === 0;

const dateErrors = (far: number[], repeated: number[]): Map<number, string> =>
  new Map([
    ...far.map((i): [number, string] => [i, t.lessonTimes.farDay]),
    ...repeated.map((i): [number, string] => [i, t.lessonTimes.sameDay]),
  ]);

export function rowsView(rows: readonly LessonRow[], { most, tz, now }: ViewAt): RowsView {
  const picks = picksFromRows(rows, tz);
  const past = pastRows(rows, { tz, now });
  const repeated = repeatedDays(rows);
  const far = farRows(rows);
  const blocked = [...repeated, ...far, ...past];
  const filled = isReady({ rows: rowsToFill(rows, most), picks, blocked });
  return {
    picks,
    errors: dateErrors(far, repeated),
    ready: filled && courseDaysFit(most, picks.length),
    heading: headingOf(most),
    progress: progressOf(most, picks.length),
    canAdd: rows.length < (most ?? MAX_ROWS),
    removable: rows.length > 1,
  };
}
