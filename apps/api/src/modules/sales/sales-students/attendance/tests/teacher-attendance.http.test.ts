import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentsApp } from '@/modules/sales/sales-students/sales-students.fakes';
import { lessonRow, NOW, STORED_HELD_REPORT, STUDENT, uuidOf } from '@/modules/sales/sales-students/attendance/student-attendance.fakes';

type App = Awaited<ReturnType<typeof studentsApp>>;
const TEACHER_ROW = '7e000000-0000-4000-8000-000000000001';
const OTHER = '7c000000-0000-4000-8000-0000000000e2';
const url = (id: string, q = '') => `/teachers/me/students/${id}/attendance${q}`;
const ME = { id: TEACHER_ROW, tz: 'America/New_York', students: [{ id: STUDENT }] };
const NINETY_DAYS_AGO = new Date(NOW.getTime() - 90 * 86_400_000);
const reasons = (items: { cancel_reason: string | null }[]) => items.map((i) => i.cancel_reason);

describe('GET /teachers/me/students/:id/attendance — her own «سجل الحضور» (docs/46 C5)', () => {
  let t: App;
  beforeAll(async () => {
    t = await studentsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.me.me.mockResolvedValue(ME);
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  });
  afterEach(() => vi.useRealTimers());

  it('only her lessons with the student, the month in HER zone; her reading of auto-held', async () => {
    t.attendance.lessons.mockResolvedValue([lessonRow(uuidOf('auto'), '2026-10-27T15:00:00+00:00')]);
    const res = await t.call('GET', url(STUDENT), { token: 'teacher' });
    expect(res.statusCode).toBe(200);
    expect(t.me.me).toHaveBeenCalledWith('t1');
    const from = new Date('2026-10-01T04:00:00Z');
    const window = { from, to: NOW, teacherId: TEACHER_ROW };
    expect(t.attendance.lessons).toHaveBeenCalledWith(STUDENT, window);
    expect(t.attendance.starts).toHaveBeenCalledWith(STUDENT, NOW, TEACHER_ROW);
    const body = res.json();
    expect([body.month, body.mine, body.items[0].kind]).toEqual(['2026-10', true, 'unmarked']);
    expect([body.totals.held, body.totals.unmarked]).toEqual([0, 1]);
  });

  it('one-lesson reasons show, hers and the admin\'s (docs/47); a series-end text never', async () => {
    const ended = { package: '8' as const, ends_on: '2026-10-01', tz: 'Asia/Riyadh' };
    t.attendance.lessons.mockResolvedValue([
      lessonRow(uuidOf('a'), '2026-10-11T15:00:00+00:00', { status: 'cancelled_by_admin', cancel_reason: 'إداري' }),
      lessonRow(uuidOf('b'), '2026-10-13T15:00:00+00:00', { status: 'cancelled_by_teacher', cancel_reason: 'سفر' }),
      lessonRow(uuidOf('c'), '2026-10-09T15:00:00+00:00', {
        status: 'cancelled_by_admin', cancel_reason: 'استرداد', rule: ended,
      }),
    ]);
    const items = (await t.call('GET', url(STUDENT), { token: 'teacher' })).json().items;
    expect(reasons(items)).toEqual(['سفر', 'إداري', null]);
  });

  it('her report per row: edit inside the window (settings minutes), null when none', async () => {
    t.attendance.lessons.mockResolvedValue([
      lessonRow(uuidOf('held'), '2026-10-28T09:00:00+00:00', { attendance: 'on_time' }),
      lessonRow(uuidOf('open'), '2026-10-27T09:00:00+00:00', { attendance: 'on_time' }),
    ]);
    t.attendance.reports.mockResolvedValue([{ ...STORED_HELD_REPORT, submitted_at: '2026-10-28T09:45:00Z' }]);
    const items = (await t.call('GET', url(STUDENT), { token: 'teacher' })).json().items;
    expect(items[0].report).toMatchObject({ can_edit: true, edit_until: '2026-10-28T10:15:00.000Z' });
    expect(items[1].report).toBeNull();
  });

  it('this student’s report is sent, a sibling’s is not: the row names who is left', async () => {
    const at = '2026-10-28T09:00:00+00:00';
    t.attendance.lessons.mockResolvedValue([
      lessonRow(uuidOf('held'), at, { attendance: 'on_time' }),
      lessonRow(uuidOf('open'), '2026-10-27T09:00:00+00:00'),
    ]);
    const aya = { id: OTHER, name: 'آية' };
    t.attendance.reportsLeft.mockResolvedValue([{ lesson_id: uuidOf('held'), student: aya }]);
    const asked = url(STUDENT, '?with=reports_left');
    const items = (await t.call('GET', asked, { token: 'teacher' })).json().items;
    expect(items[0].reports_left).toEqual([aya]);
    expect(items[1]).not.toHaveProperty('reports_left');
    // One read for the month, and only of the lessons whose own report is in.
    expect(t.attendance.reportsLeft.mock.calls).toEqual([[STUDENT, [uuidOf('held')]]]);
  });

  it('an installed app does not ask for who is left: no new key, and nothing more is read', async () => {
    t.attendance.reportsLeft.mockResolvedValue([
      { lesson_id: uuidOf('held'), student: { id: OTHER, name: 'آية' } },
    ]);
    const res = await t.call('GET', url(STUDENT), { token: 'teacher' });
    expect(res.statusCode).toBe(200);
    expect(res.body).not.toContain('reports_left');
    expect(t.attendance.reportsLeft).not.toHaveBeenCalled();
  });

  it('not hers but taught (completed) within 90 days → 200, her lessons only', async () => {
    t.attendance.taughtBy.mockResolvedValue(true);
    const res = await t.call('GET', url(OTHER), { token: 'teacher' });
    expect(res.statusCode).toBe(200);
    const query = { teacherId: TEACHER_ROW, studentId: OTHER, since: NINETY_DAYS_AGO };
    expect(t.attendance.taughtBy).toHaveBeenCalledWith(query);
    const window = { from: new Date('2026-10-01T04:00:00Z'), to: NOW, teacherId: TEACHER_ROW };
    expect(t.attendance.lessons).toHaveBeenCalledWith(OTHER, window);
  });

  it('only a lesson of hers that was rescheduled away (not taught) → 404', async () => {
    t.attendance.taughtBy.mockResolvedValue(false);
    const res = await t.call('GET', url(OTHER), { token: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'student_not_found']);
    expect(t.attendance.taughtBy).toHaveBeenCalledTimes(1);
    expect(t.attendance.lessons).not.toHaveBeenCalled();
  });

  it('a student who is not hers → 404 student_not_found, nothing read', async () => {
    const res = await t.call('GET', url(OTHER), { token: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'student_not_found']);
    expect(t.attendance.lessons).not.toHaveBeenCalled();
  });

  it('no teachers row → 404 teacher_not_linked; a bad month 400', async () => {
    const bad = await t.call('GET', url(STUDENT, '?month=2026-13'), { token: 'teacher' });
    expect(bad.statusCode).toBe(400);
    t.me.me.mockResolvedValue(null);
    const res = await t.call('GET', url(STUDENT), { token: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'teacher_not_linked']);
  });

  it('teachers only: sales, the admin and the classroom assistant are 403', async () => {
    for (const token of ['salesA', 'admin', 'assistant'] as const) {
      expect([token, (await t.call('GET', url(STUDENT), { token })).statusCode]).toEqual([token, 403]);
    }
  });
});
