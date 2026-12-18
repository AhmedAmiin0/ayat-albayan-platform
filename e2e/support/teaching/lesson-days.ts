import type { Locator } from '@playwright/test';
import { partOfDay } from '@ab/schedule';
import { ar } from '../core/fixtures';
import { webClock } from '../core/locale';
import { addDays, nextWeekSaturday } from '../core/schedule';

// The course days picker (docs/75): the first lesson's date, the days, and per day a time chip
// read against every week of the course, in the family's wall clock.

const WEEKDAY: Record<string, string> = ar.enums.weekday;
const dayName = (weekday: number): string => WEEKDAY[String(weekday)] ?? '';

interface DayAt {
  /** 0 = Sunday. */
  weekday: number;
  /** «HH:MM», the family's wall clock. */
  time: string;
  /** Weeks after next week (0 by default): the course starts on that week's Saturday. */
  weeksLater?: number;
}

/** The picked day's own region: its time, its status over every week, and its chips. */
export function lessonDayRow(step: Locator, weekday: number): Locator {
  const name = ar.courseDays.timeFor.replace('{day}', dayName(weekday));
  return step.getByRole('region', { name });
}

/** The chip of `time` in an open day row (its radio is visually hidden: press its label). */
export const timeChip = (row: Locator, time: string): Locator =>
  row.getByRole('radio', { name: new RegExp(`^${webClock(time)}`) });

/** The part of the day `time` falls in, pressed so its chips show. */
export async function openPart(row: Locator, time: string): Promise<void> {
  const part = ar.courseDays.partOfDay[partOfDay(time)];
  await row.getByRole('button', { name: new RegExp(`^${part}`) }).click();
}

/** From next week's Saturday (plus `weeksLater`), ticks the day and picks its time. */
export async function pickLessonDay(step: Locator, at: DayAt): Promise<void> {
  const start = addDays(nextWeekSaturday(), 7 * (at.weeksLater ?? 0));
  await step.getByLabel(ar.courseDays.startDate).fill(start);
  await step.getByRole('checkbox', { name: dayName(at.weekday), exact: true }).check();
  const row = lessonDayRow(step, at.weekday);
  const edit = row.getByRole('button', { name: ar.common.edit, exact: true });
  if (await edit.isVisible()) await edit.click();
  await openPart(row, at.time);
  await timeChip(row, at.time).locator('xpath=ancestor::label').click();
}
