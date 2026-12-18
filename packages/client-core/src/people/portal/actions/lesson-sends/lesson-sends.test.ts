import { describe, expect, it } from 'vitest';
import { portalLessonSends, portalSlotsQuery } from './lesson-sends';
import { answeringCall } from '../../../../core/http/testing/answering-call';

const RESULT = { lesson_id: 'l1', status: 'confirmed', counts: false };
const ids = { studentId: 's 1', lessonId: 'l1' };
const LESSON = '/portal/students/s%201/lessons/l1';
const post = (action: string, body?: unknown) => ({
  method: 'POST',
  path: `${LESSON}/${action}`,
  body,
});

describe('the family lesson sends (owner 2026-11-17)', () => {
  it('posts each action to its route, the answer parsed', async () => {
    const api = answeringCall(RESULT);
    const sends = portalLessonSends(api.call);
    expect(await sends.confirm(ids)).toEqual(RESULT);
    await sends.confirm({ ...ids, expectedStartsAt: '2026-11-18T14:30:00.000Z' });
    await sends.cancel({ ...ids, reason: 'سفر' });
    await sends.cancel(ids);
    await sends.request({ ...ids, startsAt: '2026-11-18T14:30:00.000Z' });
    await sends.withdraw(ids);
    expect(api.writes()).toEqual([
      post('confirm'),
      post('confirm', { expectedStartsAt: '2026-11-18T14:30:00.000Z' }),
      post('cancel', { reason: 'سفر' }),
      post('cancel', {}),
      post('request', { startsAt: '2026-11-18T14:30:00.000Z' }),
      post('withdraw'),
    ]);
  });

  it('an unexpected answer is refused at the boundary', async () => {
    const api = answeringCall({ ok: true });
    await expect(portalLessonSends(api.call).confirm(ids)).rejects.toThrow();
  });

  it('the slots read: one week, parsed, keyed under the portal', async () => {
    const slots = { tz: 'Africa/Cairo', step_min: 45, slots: [] };
    const api = answeringCall(slots);
    const q = portalSlotsQuery(api.call)({
      ...ids,
      from: '2026-11-15T21:00:00.000Z',
      to: '2026-11-22T21:00:00.000Z',
    });
    expect(q.queryKey[0]).toBe('portal');
    expect(await q.queryFn()).toEqual({ tz: 'Africa/Cairo', step_min: 45, slots: [] });
    expect(api.reads()).toEqual([
      {
        method: 'GET',
        path: `${LESSON}/slots?from=2026-11-15T21%3A00%3A00.000Z&to=2026-11-22T21%3A00%3A00.000Z`,
      },
    ]);
  });
});
