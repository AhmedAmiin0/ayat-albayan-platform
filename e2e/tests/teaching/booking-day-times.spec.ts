import { ar, expect, test } from '../../support/core/fixtures';
import { webClock } from '../../support/core/locale';
import { uploadInvoice } from '../../support/finance/invoice';
import { lessonsOf, resetAbrar, seedFamily, setAvailability, withSql } from '../../support/core/schedule';
import { lessonDayRow, pickLessonDay } from '../../support/teaching/lesson-days';
import { courseOf } from '../../support/sales/assistant-course';
import { riyadhToday } from '../../support/finance/money-extra';

// A time per weekday (R-SCH-06): one schedule_rules row per distinct time, via first_rule_id.

const weekday = ar.enums.weekday;
const dayAt = (day: '0' | '3', time: string) => ar.booking.dayAt.replace('{day}', weekday[day]).replace('{time}', webClock(time));

test.describe('a package with a different time on each day (R-SCH-06)', () => {
  test('Sunday 16:00 + Wednesday 18:00: two rules, one series, lessons at each day’s time', async ({ asRole, isMobile }) => {
    test.skip(isMobile, 'one teacher week per run: the desktop run covers it');
    const teacherId = await resetAbrar();
    await setAvailability(teacherId, [[0, '16:00', '18:00'], [3, '18:00', '19:00']]);
    const name = `هالة${String(Date.now()).slice(-4)}`;
    const family = await seedFamily(`أم ${name}`, [name]);
    const [studentId = ''] = family.studentIds;

    const admin = await asRole('admin');
    await admin.goto(`/admin/book?studentId=${studentId}`);
    const next = () => admin.getByRole('button', { name: ar.booking.next }).click();
    await next();
    await admin.getByRole('radio', { name: /أبرار/ }).check();
    await next();
    await next(); // package 8, 45 min
    const step = admin.getByRole('region', { name: ar.booking.steps.slot });
    await expect(step.getByText(ar.booking.pickUpToNDays.two)).toBeVisible();
    await pickLessonDay(step, { weekday: 0, time: '16:00' });
    await pickLessonDay(step, { weekday: 3, time: '18:00' });
    await expect(step.getByText(ar.courseDays.status.free)).toHaveCount(2);
    await expect(lessonDayRow(step, 0).getByText(dayAt('0', '16:00'))).toBeVisible();
    await expect(lessonDayRow(step, 3).getByText(dayAt('3', '18:00'))).toBeVisible();
    await expect(step.getByText(ar.booking.seriesFree)).toBeVisible();
    await next();
    await uploadInvoice(admin);
    const review = admin.getByRole('region', { name: ar.booking.steps.review });
    await expect(review.getByText(dayAt('0', '16:00'))).toBeVisible();
    await expect(review.getByText(dayAt('3', '18:00'))).toBeVisible();
    await admin.getByRole('button', { name: ar.booking.submit }).click();
    await expect(admin.getByRole('heading', { name: ar.booking.booked })).toBeVisible();

    // One rule per distinct time; the second points at the first (one booking, one series).
    const rules = await withSql((sql) => sql<{ id: string; byday: number[]; start_time_local: string; first_rule_id: string | null }[]>`
      select r.id, r.byday, to_char(r.start_time_local, 'HH24:MI') as start_time_local, r.first_rule_id
      from public.schedule_rules r join public.schedule_rule_students rs on rs.rule_id = r.id
      where rs.student_id = ${studentId} order by r.start_time_local`);
    expect(rules.map((r) => [r.byday, r.start_time_local])).toEqual([
      [[0], '16:00'],
      [[3], '18:00'],
    ]);
    const [first, second] = rules;
    expect(first?.first_rule_id).toBeNull();
    expect(second?.first_rule_id).toBe(first?.id);

    // Sunday lessons at 13:00Z (16:00 Riyadh), Wednesday ones at 15:00Z (18:00 Riyadh).
    const lessons = await lessonsOf(studentId);
    expect(lessons.length).toBeGreaterThanOrEqual(4);
    const times = new Set(lessons.map((l) => `${l.starts_at.getUTCDay()}@${l.starts_at.getUTCHours()}`));
    expect(times).toEqual(new Set(['0@13', '3@15']));
  });

  test('a paid package with no course: the admin books its days from the student’s card', async ({ asRole, isMobile }) => {
    test.skip(isMobile, 'one teacher week per run: the desktop run covers it');
    const teacherId = await resetAbrar();
    await setAvailability(teacherId, [[0, '16:00', '18:00']]);
    const name = `نهى${String(Date.now()).slice(-4)}`;
    const [studentId = ''] = (await seedFamily(`أم ${name}`, [name])).studentIds;
    await withSql(async (sql) => {
      const [sub] = await sql<{ id: string }[]>`insert into public.subscriptions
        (student_id, package, duration, lessons_total, price, currency, price_source, starts_on, status)
        values (${studentId}, '8', 45, 8, 240, 'SAR', '{}'::jsonb, ${riyadhToday()}, 'active') returning id`;
      await sql`insert into public.payments (subscription_id, amount, currency, method, paid_at, note)
        values (${sub?.id ?? ''}, 240, 'SAR', 'bank', now(), 'e2e seed')`;
    });

    const admin = await asRole('admin');
    await admin.goto(`/admin/students/${studentId}?tab=course`);
    const card = admin.getByRole('region', { name: ar.courseCard.title });
    await expect(card.getByText(ar.courseCard.noCourse)).toBeVisible();
    await card.getByRole('button', { name: ar.booking.bookCourseDays }).click();
    const dialog = admin.getByRole('dialog', { name: new RegExp(ar.booking.courseDays) });
    const next = () => dialog.getByRole('button', { name: ar.booking.next }).click();
    await dialog.getByRole('radio', { name: /أبرار/ }).check();
    await next();
    const step = dialog.getByRole('region', { name: ar.booking.steps.slot });
    await pickLessonDay(step, { weekday: 0, time: '16:00' });
    await expect(step.getByText(ar.booking.seriesFree)).toBeVisible();
    await next();
    await expect(dialog.getByText(ar.booking.invoice.label)).toHaveCount(0); // the package paid it
    await dialog.getByRole('button', { name: ar.booking.submit }).click();
    await expect(dialog.getByRole('heading', { name: ar.booking.booked })).toBeVisible();
    await admin.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    await expect(card.getByText(dayAt('0', '16:00'), { exact: false })).toBeVisible();
    await expect(card.getByText(ar.courseCard.noCourse)).toHaveCount(0);
    await expect(card.getByRole('button', { name: ar.booking.bookCourseDays })).toHaveCount(0);
    expect(await courseOf(studentId)).toEqual([expect.objectContaining({ lessons: 8 })]);
  });
});
