import { ar, expect, test } from '../../support/core/fixtures';
import { webClockAt } from '../../support/core/locale';
import {
  addDays,
  lessonsOf,
  queuedFor,
  resetAbrar,
  riyadh,
  seedFamily,
  seedLesson,
  setAvailability,
  withSql,
} from '../../support/core/schedule';
import { openMyLesson } from '../../support/teaching/my-calendar';

// An approved proposal moves the lesson like any reschedule (R-SCH-07, R-SCH-08).

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6] as const;
const MINUTE = 60_000;
const NOTE = 'عندي ظرف في الميعاد ده';

/** Today in Riyadh (UTC+3 all year), YYYY-MM-DD. */
function riyadhToday(now = new Date()): string {
  return new Date(now.getTime() + 3 * 60 * MINUTE).toISOString().slice(0, 10);
}

/** «HH:MM» of an instant on the e2e teacher's clock (Africa/Cairo, DST-aware). */
function cairoClock(at: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(at);
}

interface ProposalRow { status: string; proposed_starts_at: Date; note: string | null }

async function proposalOf(lessonId: string): Promise<ProposalRow | undefined> {
  return withSql(async (sql) => {
    const [row] = await sql<ProposalRow[]>`
      select status, proposed_starts_at, note from public.lesson_proposals where lesson_id = ${lessonId}`;
    return row;
  });
}

test.describe('lesson proposal — teacher proposes, admin approves (R-SCH-08)', () => {
  test('«اقترح موعدًا آخر» 90 minutes later → «وافق على الموعد» → the lesson moved', async ({ asRole }) => {
    // Approving runs the usual conflict check, so the teacher works 10:00-22:00 Riyadh daily.
    const teacherId = await resetAbrar();
    await setAvailability(teacherId, EVERY_DAY.map((d) => [d, '10:00', '22:00']));
    const family = await seedFamily('أم ريم', ['ريم']);
    const [studentId = ''] = family.studentIds;
    const startsAt = riyadh(addDays(riyadhToday(), 2), '14:00');
    const lessonId = await seedLesson({ teacherId, studentId, startsAt, minutes: 45 });
    const movedTo = new Date(startsAt.getTime() + 90 * MINUTE);

    const teacher = await asRole('teacher');
    const card = (await openMyLesson(teacher, { name: /ريم/, at: startsAt })).getByRole('article');
    await card.getByRole('button', { name: ar.teacherDash.proposeReschedule }).click();
    // The form sits in the card from 640px and in a full-screen dialog on a phone: find it by name.
    const form = teacher.getByRole('form', { name: ar.teacherDash.propose.title });
    const time = form.getByLabel(ar.teacherDash.propose.time);
    await expect(time).toHaveValue(cairoClock(startsAt));
    await time.selectOption(cairoClock(movedTo));
    await form.getByLabel(ar.teacherDash.propose.note).fill(NOTE);
    await form.getByRole('button', { name: ar.teacherDash.propose.submit }).click();
    await expect(teacher.getByRole('status').filter({ hasText: ar.teacherDash.propose.sent })).toBeVisible();
    const waiting = ar.teacherDash.propose.pending.split('{when}')[1] ?? '';
    await expect(card.getByText(waiting)).toBeVisible();
    const proposed = await proposalOf(lessonId);
    expect(proposed).toMatchObject({ status: 'pending', note: NOTE });
    expect(proposed?.proposed_starts_at.toISOString()).toBe(movedTo.toISOString());

    const admin = await asRole('admin');
    await admin.goto('/admin/schedule');
    const panel = admin.getByRole('region', { name: new RegExp(ar.lessons.proposal.title) });
    // Folded under its count until opened, so the week grid keeps the top of the page.
    await panel.locator('summary').click();
    await panel.getByRole('button', { name: /ريم/ }).click();
    const drawer = admin.getByRole('dialog', { name: 'ريم' });
    await expect(drawer.getByText(NOTE)).toBeVisible();
    await drawer.getByRole('button', { name: ar.lessons.proposal.approve }).click();
    await expect(admin.getByRole('status')).toHaveText(ar.lessons.proposal.approved);

    // Moved: the old row is closed, the new one starts at the proposed instant.
    const rows = await lessonsOf(studentId);
    expect(rows.map((l) => [l.status, l.starts_at.toISOString()])).toEqual([
      ['rescheduled', startsAt.toISOString()],
      ['scheduled', movedTo.toISOString()],
    ]);
    expect(await proposalOf(lessonId)).toMatchObject({ status: 'approved' });
    await expect
      .poll(() => queuedFor(family.guardianId))
      .toContainEqual(expect.objectContaining({ template_key: 'booking_confirmation', status: 'queued' }));

    const mine = await openMyLesson(teacher, { name: /ريم/, at: movedTo, last: true });
    const moved = mine.getByRole('article', { name: new RegExp(`^${webClockAt(movedTo, 'Africa/Cairo')} ريم`) });
    await expect(moved).toBeVisible();
    await expect(teacher.getByText(waiting)).toHaveCount(0);
  });
});
