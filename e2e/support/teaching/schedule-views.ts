import type { Locator, Page } from '@playwright/test';
import { dateText } from '@ab/time';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { insertLesson, insertTeacher } from '../people/admin-extra';
import { ar, expect } from '../core/fixtures';
import { addDays, riyadh, seedFamily } from '../core/schedule';
import { riyadhDay, weekOf } from './schedule-extra';

// Helpers of schedule-views.spec.ts: the admin schedule's day / week / month switch.

const SHOTS = join(import.meta.dirname, '..', '..', 'screenshots', 'schedule-views');
const WIDTHS = [1280, 390] as const;

export const LABELS = {
  period: ar.schedule.periodLabel,
  dayStyle: ar.schedule.dayStyleLabel,
  weekStyle: ar.schedule.weekStyleLabel,
  day: ar.schedule.viewDay,
  week: ar.schedule.viewWeek,
  month: ar.schedule.viewMonth,
  detailed: ar.schedule.viewDetailed,
  compact: ar.schedule.viewCompact,
  calendar: ar.schedule.viewCalendar,
  table: ar.schedule.viewTable,
};

export const NAV = {
  day: { prev: ar.schedule.prevDay, next: ar.schedule.nextDay, now: ar.schedule.today },
  week: { prev: ar.schedule.prevWeek, next: ar.schedule.nextWeek, now: ar.schedule.thisWeek },
  month: {
    prev: ar.teacherSchedule.prevMonth,
    next: ar.teacherSchedule.nextMonth,
    now: ar.teacherSchedule.thisMonth,
  },
};

export interface ViewsSeed {
  teacherIds: string[];
  students: { a: string; b: string; c: string };
  /** Two overlapping lessons (A 10:00, B 10:15: the widest times) on this day; never today. */
  busyDay: string;
}

/** This week's days without today, so a day head reads as a date, not as today. */
function weekDaysButToday(): string[] {
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekOf(now), i));
  return days.filter((d) => d !== riyadhDay(now));
}

export async function seedViews(stamp: number): Promise<ViewsSeed> {
  const days = weekDaysButToday();
  const busyDay = days[0] ?? '';
  const otherDay = days.at(-1) ?? '';
  const students = { a: `Student A ${stamp}`, b: `Student B ${stamp}`, c: `Student C ${stamp}` };
  const teacherIds = [
    await insertTeacher({ name: `Teacher V1 ${stamp}` }),
    await insertTeacher({ name: `Teacher V2 ${stamp}` }),
  ];
  const family = await seedFamily(`Guardian V ${stamp}`, Object.values(students));
  const [a, b, c] = family.studentIds;
  const lessons = [
    { teacher: teacherIds[0], student: a, at: riyadh(busyDay, '10:00') },
    { teacher: teacherIds[1], student: b, at: riyadh(busyDay, '10:15') },
    { teacher: teacherIds[0], student: c, at: riyadh(otherDay, '19:00') },
  ];
  for (const l of lessons) {
    await insertLesson({
      teacherId: l.teacher ?? '',
      studentId: l.student ?? '',
      startsAt: l.at,
      status: 'confirmed',
      link: `https://meet.jit.si/ab-views-${stamp}`,
    });
  }
  return { teacherIds, students, busyDay };
}

/** A switch: the kit renders a radiogroup of radios or a group of pressed buttons. */
export const switchOf = (page: Page, name: string): Locator =>
  page
    .getByRole('radiogroup', { name, exact: true })
    .or(page.getByRole('group', { name, exact: true }));

export const chosen = (page: Page, group: string, name: string): Locator =>
  switchOf(page, group)
    .getByRole('radio', { name, exact: true, checked: true })
    .or(switchOf(page, group).getByRole('button', { name, exact: true, pressed: true }));

export async function pick(page: Page, group: string, name: string): Promise<void> {
  const scope = switchOf(page, group);
  await scope
    .getByRole('radio', { name, exact: true })
    .or(scope.getByRole('button', { name, exact: true }))
    .click();
  await expect(chosen(page, group, name)).toBeVisible();
}

const dayMonth = (date: string): string =>
  dateText(
    new Date(`${date}T00:00:00Z`),
    { tz: 'UTC', locale: 'ar' },
    { day: 'numeric', month: 'long' },
  );

/** A week day head or month day cell: named by scheduleViews.openDay or «<day month>, <count>». */
export function dayOpener(scope: Locator, date: string): Locator {
  const prefix = ar.scheduleViews.openDay.split('{date}')[0] ?? '';
  const name = new RegExp(`^(${prefix}.*)?${dayMonth(date)}(،|$)`);
  return scope.getByRole('button', { name }).or(scope.getByRole('link', { name })).first();
}

export const lessonButton = (scope: Page | Locator, student: string): Locator =>
  scope.getByRole('button', { name: new RegExp(student) });

export const week = (page: Page): Locator => page.getByTestId('calendar-week');
export const month = (page: Page): Locator => page.getByTestId('calendar-month');

export const statusTabs = (page: Page): Locator =>
  page.getByRole('tablist', { name: ar.sales.academySchedule.status.label });

/** Previous, next, previous, then today: the period never changes. */
export async function stepKeeps(page: Page, period: keyof typeof NAV): Promise<void> {
  const nav = NAV[period];
  await page.getByRole('button', { name: nav.next, exact: true }).click();
  await expect(chosen(page, LABELS.period, LABELS[period])).toBeVisible();
  await page.getByRole('button', { name: nav.prev, exact: true }).click();
  await page.getByRole('button', { name: nav.prev, exact: true }).click();
  await expect(chosen(page, LABELS.period, LABELS[period])).toBeVisible();
  await page.getByRole('button', { name: nav.now, exact: true }).click();
  await expect(page.getByRole('button', { name: nav.now, exact: true })).toBeDisabled();
  await expect(chosen(page, LABELS.period, LABELS[period])).toBeVisible();
}

/** Full-page shots at each width, back at 1280 after. */
export async function shoot(page: Page, view: string): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: join(SHOTS, `${view}-${width}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: WIDTHS[0], height: 900 });
}
