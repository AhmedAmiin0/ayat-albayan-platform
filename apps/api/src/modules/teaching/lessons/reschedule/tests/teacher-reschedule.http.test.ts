import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { lessonsApp } from '@/modules/teaching/lessons/test-app';

// docs/72 Part 7 item 1: the teacher's scope of the one-lesson reschedule, through the real route.

type Harness = Awaited<ReturnType<typeof lessonsApp>>;
const url = `/teachers/me/lessons/${LESSON_ID}/reschedule`;
const NEW_START = '2026-10-05T14:00:00.000Z';
/** Two days before the fake lesson (Sunday 2026-10-04 14:00 UTC). */
const BEFORE = new Date('2026-10-02T10:00:00Z');
const guardian = {
  id: 'G1',
  name: 'أم سهيلة',
  phone_e164: '+447700900001',
  tz: 'Europe/London',
  profile_id: null,
};
const teacher = {
  id: TEACHER_ID,
  profile_id: null,
  phone_e164: '+201000000001',
  tz: 'Africa/Cairo',
  display_name_ar: 'أبرار',
  status: 'active' as const,
  profile: { disabled_at: null },
};
const student = { id: 'S1', name: 'سهيلة', tz: 'Asia/Riyadh', profile_id: null, guardian };

describe('POST /teachers/me/lessons/:id/reschedule (docs/72 Part 7 item 1)', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await lessonsApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    h.reset();
    vi.useFakeTimers({ now: BEFORE, toFake: ['Date'] });
    h.notices.lesson.mockImplementation(async (id: string) => ({
      id,
      starts_at: NEW_START,
      teacher,
      lesson_students: [{ student }],
    }));
  });
  afterEach(() => vi.useRealTimers());

  const move = (body: object, token: 'teacher' | 'guardian' | 'admin' = 'teacher') =>
    h.call({ method: 'POST', url, token, body });
  const queued = () => h.notices.queue.mock.calls.flatMap(([rows]) => rows);

  it('moves her own lesson: old row rescheduled, a new one with her, the reason kept', async () => {
    const res = await move({ startsAt: NEW_START, reason: 'سفر' });
    expect(res.statusCode).toBe(200);
    const change = h.writer.apply.mock.calls[0]?.[0];
    expect(change.changes[0]).toMatchObject({
      id: LESSON_ID,
      to_status: 'rescheduled',
      cancel_reason: 'سفر',
    });
    const moved = { teacher_id: TEACHER_ID, starts_at: NEW_START, override_reason: null };
    expect(change.lessons[0]).toMatchObject(moved);
    const checked = { teacherId: TEACHER_ID, excludeIds: [LESSON_ID] };
    expect(h.checker.check).toHaveBeenCalledWith(expect.objectContaining(checked));
  });

  it('the family and the teacher hear lesson_rescheduled through the schedule notices', async () => {
    expect((await move({ startsAt: NEW_START })).statusCode).toBe(200);
    const newId = String(h.writer.apply.mock.calls[0]?.[0].lessons[0].id);
    expect(queued().map((r) => [r.phone_e164, r.template_key, r.lesson_id])).toEqual([
      ['+201000000001', 'lesson_rescheduled', newId],
      ['+447700900001', 'lesson_rescheduled', newId],
    ]);
  });

  it('the time it already has → 200, nothing written and nobody told', async () => {
    const res = await move({ startsAt: '2026-10-04T17:00:00+03:00', reason: 'سفر' });
    expect(res.statusCode).toBe(200);
    expect(h.writer.apply).not.toHaveBeenCalled();
    expect(h.checker.check).not.toHaveBeenCalled();
    expect(queued()).toEqual([]);
  });

  it("another teacher's lesson → 403, nothing written", async () => {
    h.lessons.get.mockResolvedValue(lessonRow({ teacher_id: OTHER_TEACHER_ID }));
    expect((await move({ startsAt: NEW_START })).statusCode).toBe(403);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('a started or past lesson → 409 lesson_started by the server clock', async () => {
    vi.setSystemTime(new Date('2026-10-04T14:00:00Z'));
    const res = await move({ startsAt: '2026-10-06T14:00:00Z' });
    expect([res.statusCode, res.json().code]).toEqual([409, 'lesson_started']);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('a closed lesson → 409 invalid_transition', async () => {
    h.lessons.get.mockResolvedValue(lessonRow({ status: 'cancelled_by_admin' }));
    const res = await move({ startsAt: NEW_START });
    expect([res.statusCode, res.json().code]).toEqual([409, 'invalid_transition']);
  });

  it('a clash → 409 conflict with the clashes, never overridden', async () => {
    const clash = { kind: 'teacher_busy', startsAt: NEW_START, endsAt: '2026-10-05T14:45:00.000Z' };
    h.checker.check.mockResolvedValue([clash]);
    const res = await move({ startsAt: NEW_START });
    expect([res.statusCode, res.json().code]).toEqual([409, 'conflict']);
    expect(res.json().conflicts).toEqual([clash]);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('another teacher or an override in the body → 400; a past new time → 400 date_in_past', async () => {
    const other = { startsAt: NEW_START, teacherId: OTHER_TEACHER_ID };
    expect((await move(other)).statusCode).toBe(400);
    expect((await move({ startsAt: NEW_START, override: { reason: 'x' } })).statusCode).toBe(400);
    const past = await move({ startsAt: '2026-10-01T10:00:00Z' });
    expect([past.statusCode, past.json().code]).toEqual([400, 'date_in_past']);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('teachers only: a guardian is 403', async () => {
    expect((await move({ startsAt: NEW_START }, 'guardian')).statusCode).toBe(403);
  });
});
