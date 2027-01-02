import { courseCardSchema, joinNames } from '@ab/shared';
import { ar, expect, test } from '../../../support/core/fixtures';
import {
  lessonsOf,
  queuedFor,
  resetAbrar,
  seedFamily,
  setAvailability,
} from '../../../support/core/schedule';
import { USERS } from '../../../support/core/users';
import { uploadInvoice } from '../../../support/finance/invoice';
import { pickLessonDay } from '../../../support/teaching/lesson-days';
import { apiAs, tokenOf } from '../../../support/teaching/lesson-flow';
import { openLessonDrawer, weekGrid, weekOf } from '../../../support/teaching/schedule-extra';

// R-SCH-13: a booked weekly course of one family takes a student of another one, from the calendar:
// both names on the calendar and the lesson without a reload, then one lesson without them again.

const words = ar.lessons.place;

test.describe('a student joins a lesson that is already booked', () => {
  test('booked for one family, shared with another, and one lesson given back', async ({
    asRole,
    request,
  }) => {
    const teacherId = await resetAbrar();
    await setAvailability(teacherId, [[0, '16:00', '18:00']]);
    const stamp = String(Date.now()).slice(-4);
    const [first, added] = [`سارة${stamp}`, `ليان${stamp}`];
    const one = await seedFamily(`أم ${first}`, [first]);
    const two = await seedFamily(`أم ${added}`, [added]);
    const [firstId = '', addedId = ''] = [one.studentIds[0], two.studentIds[0]];

    const page = await asRole('admin');
    await page.goto(`/admin/book?studentId=${firstId}`);
    const next = () => page.getByRole('button', { name: ar.booking.next }).click();
    await next();
    await page.getByRole('radio', { name: /أبرار/ }).check();
    await next();
    await next();
    const step = page.getByRole('region', { name: ar.booking.steps.slot });
    await pickLessonDay(step, { weekday: 0, time: '16:00' });
    await next();
    await uploadInvoice(page);
    await page.getByRole('button', { name: ar.booking.submit }).click();
    await expect(page.getByRole('heading', { name: ar.booking.booked })).toBeVisible();

    const lessons = await lessonsOf(firstId);
    const at = lessons[0]?.starts_at ?? new Date();
    const drawer = await openLessonDrawer(page, { week: weekOf(at), teacherId, name: first, at });
    await drawer.getByRole('button', { name: words.add }).click();
    await drawer.getByRole('textbox', { name: ar.common.search }).fill(added);
    await drawer.getByRole('button', { name: new RegExp(added) }).click();
    await expect(drawer.getByText(words.packageNone)).toBeVisible();
    await expect(drawer.getByText(words.told)).toBeVisible();
    await drawer.getByText(ar.lessons.scope.rule, { exact: true }).click();
    await drawer.getByText(words.free, { exact: true }).click();
    await drawer.getByRole('button', { name: words.addSubmit }).click();
    await expect(page.getByRole('status').filter({ hasText: words.added })).toBeVisible();

    // The calendar shows both at once, and so does the lesson.
    const both = joinNames(
      [first, added].sort((a, b) => a.localeCompare(b, 'ar')),
      'ar',
    );
    await weekGrid(page)
      .getByRole('button', { name: new RegExp(added) })
      .first()
      .click();
    const shared = page.getByRole('dialog', { name: both });
    await expect(shared).toBeVisible();
    expect(await lessonsOf(addedId)).toHaveLength(lessons.length);
    // The student's own card knows the other course, also without a package.
    const admin = apiAs(request, await tokenOf(USERS.admin.email, USERS.admin.password));
    const read = await admin('get', `/students/${addedId}/course-card`);
    const card = courseCardSchema.parse(await read.json());
    expect(card.shared).toMatchObject({ toBook: null, courses: [{ days: [{ weekday: 0 }] }] });
    expect(card.upcoming).not.toHaveLength(0);
    expect((await queuedFor(two.guardianId)).map((m) => m.template_key)).toHaveLength(1);
    expect(await queuedFor(one.guardianId)).toHaveLength(1);

    await shared.getByRole('button', { name: words.remove }).click();
    await shared.locator('label').filter({ hasText: added }).click();
    await expect(shared.getByText(words.removeNotTold)).toBeVisible();
    await shared.getByRole('button', { name: words.removeSubmit }).click();
    await expect(page.getByRole('status').filter({ hasText: words.removed })).toBeVisible();
    await expect(weekGrid(page).getByRole('button', { name: new RegExp(added) })).toHaveCount(0);
    await expect(weekGrid(page).getByRole('button', { name: new RegExp(first) })).not.toHaveCount(
      0,
    );
    expect(await lessonsOf(addedId)).toHaveLength(lessons.length - 1);
  });
});
