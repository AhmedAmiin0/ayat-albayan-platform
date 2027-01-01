import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LESSON_ID, STUDENT_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { lessonsApp } from '@/modules/teaching/lessons/test-app';
import { monthLessonRow, monthTeacherRow } from '@/modules/teaching/lessons/month/month.fakes';

type Harness = Awaited<ReturnType<typeof lessonsApp>>;
// December 2026 in whole academy weeks, Riyadh midnights: 2026-11-28 to 2027-01-02, 35 days.
const MONTH = 'from=2026-11-27T21:00:00Z&to=2027-01-01T21:00:00Z';
const WINDOW = { from: new Date('2026-11-27T21:00:00Z'), to: new Date('2027-01-01T21:00:00Z') };

describe('GET /lessons/month (the month grid)', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await lessonsApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    h.reset();
    h.month.teachers.mockResolvedValue([monthTeacherRow()]);
    h.month.lessons.mockResolvedValue([monthLessonRow()]);
  });

  it('answers the teachers and the lessons with only what a cell draws', async () => {
    const res = await h.call({ method: 'GET', url: `/lessons/month?${MONTH}` });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      from: '2026-11-27T21:00:00.000Z',
      to: '2027-01-01T21:00:00.000Z',
      teachers: [monthTeacherRow()],
      lessons: [
        {
          id: LESSON_ID,
          starts_at: '2026-12-24T15:00:00.000Z',
          ends_at: '2026-12-24T15:30:00.000Z',
          status: 'confirmed',
          teacher_id: TEACHER_ID,
          trial: true,
          makeup: false,
          students: [{ id: STUDENT_ID, name: 'Student A' }],
        },
      ],
    });
  });

  it('two reads, never the working hours, the lesson views or the unpaid flags', async () => {
    await h.call({ method: 'GET', url: `/lessons/month?${MONTH}&teacherId=${TEACHER_ID}` });
    expect(h.month.teachers).toHaveBeenCalledWith({ ...WINDOW, teacherId: TEACHER_ID });
    expect(h.month.lessons).toHaveBeenCalledWith({ ...WINDOW, teacherId: TEACHER_ID });
    for (const read of [
      h.overview.slots,
      h.overview.timeOff,
      h.lessons.window,
      h.unpaid.studentIds,
    ]) {
      expect(read).not.toHaveBeenCalled();
    }
  });

  it('six weeks are allowed; more is 400 range_too_large, as the lists keep 31 days', async () => {
    const six = 'from=2026-04-24T21:00:00Z&to=2026-06-05T21:00:00Z';
    expect((await h.call({ method: 'GET', url: `/lessons/month?${six}` })).statusCode).toBe(200);
    const long = 'from=2026-04-24T21:00:00Z&to=2026-06-06T21:00:00Z';
    const res = await h.call({ method: 'GET', url: `/lessons/month?${long}` });
    expect([res.statusCode, res.json().message]).toEqual([400, 'range_too_large']);
    const list = await h.call({ method: 'GET', url: `/lessons/overview?${six}` });
    expect([list.statusCode, list.json().message]).toEqual([400, 'range_too_large']);
  });

  it('admin only: a teacher or guardian gets 403', async () => {
    for (const token of ['teacher', 'guardian'] as const) {
      const res = await h.call({ method: 'GET', url: `/lessons/month?${MONTH}`, token });
      expect(res.statusCode).toBe(403);
    }
  });
});
