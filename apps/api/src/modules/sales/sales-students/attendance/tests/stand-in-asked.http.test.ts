import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { studentsApp } from '@/modules/sales/sales-students/sales-students.fakes';
import {
  lessonRow,
  NOW,
  STUDENT,
  TEACHER_ROW,
  uuidOf,
} from '@/modules/sales/sales-students/attendance/student-attendance.fakes';

// Apps already on phones refuse a whole answer over a key they do not know, so who stood in is
// told only to a client that asks (docs/83 §5.7).

const AT = '2026-10-20T15:00:00+00:00';
const STAND_IN = '7e000000-0000-4000-8000-000000000002';
const GIVEN = lessonRow(uuidOf('given'), AT, {
  status: 'rescheduled',
  moved_to: [{ starts_at: AT, teacher_id: STAND_IN, stand_in_for: TEACHER_ROW }],
});
const ROUTES = [
  ['salesA', `/sales/students/${STUDENT}/attendance`, 'items'],
  ['admin', `/students/${STUDENT}/attendance`, 'items'],
  ['teacher', `/teachers/me/students/${STUDENT}/attendance`, 'items'],
  ['teacher', `/teachers/me/students/${STUDENT}`, 'upcoming'],
] as const;

let t: Awaited<ReturnType<typeof studentsApp>>;
beforeAll(async () => {
  t = await studentsApp();
});
afterAll(() => t.app.close());
beforeEach(() => {
  t.reset();
  t.me.me.mockResolvedValue({ id: TEACHER_ROW, tz: 'Asia/Riyadh', students: [{ id: STUDENT }] });
  t.attendance.lessons.mockResolvedValue([GIVEN]);
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

it.each(ROUTES)('%s %s: a plain call hears of a closed lesson alone', async (token, url, list) => {
  const res = await t.call('GET', url, { token });
  expect(res.statusCode).toBe(200);
  const [row] = res.json()[list];
  expect(row).toMatchObject({ status: 'rescheduled', moved_to: null });
  expect(row).not.toHaveProperty('given_to_stand_in');
});

it.each(ROUTES)('%s %s: whoever asks hears that somebody stood in', async (token, url, list) => {
  const res = await t.call('GET', `${url}?with=given_to_stand_in`, { token });
  expect(res.json()[list]).toMatchObject([{ given_to_stand_in: true }]);
});

it('a lesson a stand-in holds is no move in the totals, asked or not', async () => {
  const url = `/students/${STUDENT}/attendance`;
  const answers = [url, `${url}?with=given_to_stand_in`].map((path) =>
    t.call('GET', path, { token: 'admin' }),
  );
  for (const res of await Promise.all(answers)) expect(res.json().totals.rescheduled).toBe(0);
});
