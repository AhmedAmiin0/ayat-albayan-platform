import type { Page } from '@playwright/test';
import { dropTeacher } from '../../support/people/admin-extra';
import { ar, expect, test } from '../../support/core/fixtures';
import { weekGrid } from '../../support/teaching/schedule-extra';
import {
  chosen,
  dayOpener,
  LABELS,
  lessonButton,
  month,
  pick,
  seedViews,
  shoot,
  statusTabs,
  stepKeeps,
  switchOf,
  week,
  type ViewsSeed,
} from '../../support/teaching/schedule-views';
import { expectWholeLines } from '../../support/teaching/whole-lines';

// R-SCH-01: one period switch (day / week / month) on /admin/schedule, a style per period, the
// choice kept on the device. Lessons sit in the current week, so every period opens on them.

const STAMP = Date.now() % 1_000_000;
let seed: ViewsSeed;

async function expectDayOf(page: Page, s: ViewsSeed): Promise<void> {
  await expect(chosen(page, LABELS.period, LABELS.day)).toBeVisible();
  await expect(lessonButton(page, s.students.a).first()).toBeVisible();
  await expect(lessonButton(page, s.students.b).first()).toBeVisible();
}

test.describe('admin schedule periods: day, week and month (R-SCH-01)', () => {
  test.beforeAll(async () => {
    seed = await seedViews(STAMP);
  });

  test.afterAll(async () => {
    for (const id of seed.teacherIds) await dropTeacher(id);
  });

  test('day, compact, week calendar, week table and month; days and lessons open', async ({
    asRole,
  }) => {
    const page = await asRole('admin');
    await page.goto('/admin/schedule');
    await expect(switchOf(page, LABELS.period)).toBeVisible();

    await pick(page, LABELS.period, LABELS.day);
    await pick(page, LABELS.dayStyle, LABELS.detailed);
    await expect(page.getByRole('region', { name: ar.schedule.dayBoard })).toBeVisible();
    await expect(statusTabs(page)).toHaveCount(0);
    await pick(page, LABELS.dayStyle, LABELS.compact);
    await expect(statusTabs(page)).toBeVisible();

    await pick(page, LABELS.period, LABELS.week);
    await expect(switchOf(page, LABELS.dayStyle)).toHaveCount(0);
    await pick(page, LABELS.weekStyle, LABELS.calendar);
    await expect(week(page)).toBeVisible();
    // The two overlapping lessons: side by side, or merged into one block named by their count.
    const pair = ar.schedule.lessonCount.two;
    await expect(
      lessonButton(week(page), seed.students.a)
        .or(lessonButton(week(page), pair))
        .first(),
    ).toBeVisible();
    await lessonButton(week(page), seed.students.c).first().click();
    const drawer = page.getByRole('dialog', { name: seed.students.c });
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    await dayOpener(week(page), seed.busyDay).click();
    await expectDayOf(page, seed);
    await expect(statusTabs(page)).toBeVisible(); // the compact day is still the day style

    await pick(page, LABELS.period, LABELS.week);
    await pick(page, LABELS.weekStyle, LABELS.table);
    await expect(week(page)).toHaveCount(0);
    await expect(weekGrid(page)).toBeVisible();
    await expect(lessonButton(weekGrid(page), seed.students.c).first()).toBeVisible();

    await pick(page, LABELS.period, LABELS.month);
    await expect(switchOf(page, LABELS.weekStyle)).toHaveCount(0);
    await expect(month(page)).toBeVisible();
    await expect(month(page).locator('[aria-current="date"]')).toHaveCount(1);
    await dayOpener(month(page), seed.busyDay).click();
    await expectDayOf(page, seed);
  });

  test('previous, next and today keep the period; a reload keeps the last choice', async ({
    asRole,
  }) => {
    const page = await asRole('admin');
    await page.goto('/admin/schedule');
    await pick(page, LABELS.period, LABELS.day);
    await stepKeeps(page, 'day');

    await pick(page, LABELS.period, LABELS.week);
    await pick(page, LABELS.weekStyle, LABELS.calendar);
    await stepKeeps(page, 'week');
    await expect(week(page)).toBeVisible();

    await pick(page, LABELS.period, LABELS.month);
    await stepKeeps(page, 'month');
    await expect(month(page)).toBeVisible();

    await page.reload();
    await expect(chosen(page, LABELS.period, LABELS.month)).toBeVisible();
    await expect(month(page)).toBeVisible();
    await page.goto('/admin/schedule');
    await expect(month(page)).toBeVisible();

    await pick(page, LABELS.period, LABELS.week);
    await pick(page, LABELS.weekStyle, LABELS.table);
    await page.goto('/admin/schedule');
    await expect(chosen(page, LABELS.weekStyle, LABELS.table)).toBeVisible();
    await expect(weekGrid(page)).toBeVisible();
  });

  test('screenshots of day, compact, week and month at 1280 and 390 px', async ({ asRole }) => {
    test.skip(test.info().project.name !== 'desktop', 'one set of screenshots, from desktop');
    const page = await asRole('admin');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/admin/schedule');
    await pick(page, LABELS.period, LABELS.week);
    await pick(page, LABELS.weekStyle, LABELS.calendar);
    await dayOpener(week(page), seed.busyDay).click();
    await pick(page, LABELS.dayStyle, LABELS.detailed);
    await expectDayOf(page, seed);
    await shoot(page, 'day');
    await pick(page, LABELS.dayStyle, LABELS.compact);
    await expectDayOf(page, seed);
    await shoot(page, 'compact');

    await pick(page, LABELS.period, LABELS.week);
    await pick(page, LABELS.weekStyle, LABELS.calendar);
    await expect(lessonButton(week(page), seed.students.c).first()).toBeVisible();
    await expectWholeLines(page, week(page));
    await shoot(page, 'week');
    await pick(page, LABELS.period, LABELS.month);
    await expect(month(page)).toBeVisible();
    await shoot(page, 'month');
  });
});
