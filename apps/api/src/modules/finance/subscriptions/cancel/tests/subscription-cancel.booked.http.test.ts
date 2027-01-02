import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { SUB_ID, subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import {
  ADMIN,
  moneyApp,
  resetMocks,
  type Mocks,
} from '@/modules/finance/subscriptions/tests/test-app';

// A package made by mistake with its lessons booked (AB-1092): cancelled with them, in one RPC.

const url = `/subscriptions/${SUB_ID}/cancel`;
const LESSONS = Array.from({ length: 8 }, (_, i) => `1e550000-0000-4000-8000-00000000000${i}`);
const cancelled = subRow({ status: 'cancelled', cancelled_by: ADMIN.id });

describe('POST /subscriptions/:id/cancel with booked lessons', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof moneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await moneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    m.subs.get.mockResolvedValueOnce(subRow()).mockResolvedValue(cancelled);
    m.cancels.lessonCounts.mockResolvedValue({ booked: 8, held: 0 });
    m.cancels.cancel.mockResolvedValue({ cancelled: LESSONS });
  });

  it('8 booked lessons: cancelled with the package, the answer counts them, the student is not churned', async () => {
    const events = app.get(LessonEvents);
    const changed = vi.spyOn(events, 'changed');
    const notice = vi.spyOn(events, 'scheduleChanged');
    const res = await call({ method: 'POST', url, body: { reason: 'باقة خاطئة', lessons: 8 } });
    expect([res.statusCode, res.json().status, res.json().cancelled_lessons]).toEqual([
      200,
      'cancelled',
      8,
    ]);
    expect(m.cancels.cancel).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenCalledWith(LESSONS);
    expect(notice).toHaveBeenCalledTimes(8);
    expect(notice).toHaveBeenCalledWith({
      kind: 'lesson_cancelled',
      lessonId: LESSONS[0],
      actorId: ADMIN.id,
      audience: 'teacher',
    });
    expect(m.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ after: { status: 'cancelled', cancelled_lessons: LESSONS } }),
    );
    expect(m.statuses.move).not.toHaveBeenCalledWith(
      expect.anything(),
      'churned',
      expect.anything(),
    );
  });

  it('no count (an old app) or a stale one: 409 has_lessons, nothing changes', async () => {
    m.subs.get.mockReset().mockResolvedValue(subRow());
    for (const body of [{ reason: 'x' }, {}, { lessons: 7 }, { lessons: 0 }]) {
      const res = await call({ method: 'POST', url, body });
      expect([res.statusCode, res.json().code]).toEqual([409, 'has_lessons']);
    }
    expect(m.cancels.cancel).not.toHaveBeenCalled();
    expect(m.audit.record).not.toHaveBeenCalled();
  });

  it('a package with no booked lesson cancels without a count', async () => {
    m.cancels.lessonCounts.mockResolvedValue({ booked: 0, held: 0 });
    m.cancels.cancel.mockResolvedValue({ cancelled: [] });
    const res = await call({ method: 'POST', url, body: { reason: 'x' } });
    expect([res.statusCode, res.json().cancelled_lessons]).toEqual([200, 0]);
  });

  it('an open pause on its rules: 409 has_lessons, nothing cancelled', async () => {
    m.cancels.pausedRules.mockResolvedValue(true);
    const res = await call({ method: 'POST', url, body: { lessons: 8 } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'has_lessons']);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('another student shares its lessons: 409 names who to take off, nothing cancelled', async () => {
    const tie = { student: 'ليان', startsAt: '2026-11-04T14:00:00.000Z' };
    m.cancels.tie.mockResolvedValue(tie);
    const res = await call({ method: 'POST', url, body: { lessons: 8 } });
    expect([res.statusCode, res.json()]).toMatchObject([
      409,
      { code: 'course_unattributed', ...tie },
    ]);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('a moved lesson is not held: only its replacement is counted and cancelled', async () => {
    m.cancels.lessonCounts.mockResolvedValue({ booked: 1, held: 0 });
    m.cancels.cancel.mockResolvedValue({ cancelled: [LESSONS[0]] });
    const res = await call({ method: 'POST', url, body: { lessons: 1 } });
    expect([res.statusCode, res.json().cancelled_lessons]).toEqual([200, 1]);
  });

  it('a lesson held or past is not booked: 409 has_lessons, nothing cancelled or told', async () => {
    m.cancels.lessonCounts.mockResolvedValue({ booked: 5, held: 1 });
    const res = await call({ method: 'POST', url, body: { lessons: 5 } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'has_lessons']);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('a lesson FIFO used counts as held even when no lesson row of it is left', async () => {
    m.cancels.lessonCounts.mockResolvedValue({ booked: 0, held: 0 });
    m.subs.get.mockReset().mockResolvedValue(subRow({ lessons_used_before: 2 }));
    m.balances.forSubscriptions.mockResolvedValue(
      new Map([
        [
          SUB_ID,
          {
            subscription_id: SUB_ID,
            lessons_total: 8,
            lessons_used: 2,
            remaining: 6,
            ended_at: null,
            projected_end_at: null,
          },
        ],
      ]),
    );
    const res = await call({ method: 'POST', url });
    expect([res.statusCode, res.json().code]).toEqual([409, 'has_lessons']);
  });

  it('money wins over booked lessons: 409 has_payments, nothing cancelled', async () => {
    m.subs.paid.mockResolvedValue(new Map([[SUB_ID, 50]]));
    const res = await call({ method: 'POST', url });
    expect([res.statusCode, res.json().code]).toEqual([409, 'has_payments']);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('a blocking commission refuses; so does the DB guard rolling the whole cancel back', async () => {
    m.cancels.laterCommission.mockResolvedValue(true);
    expect((await call({ method: 'POST', url, body: { lessons: 8 } })).json().code).toBe('has_commission');
    m.cancels.laterCommission.mockResolvedValue(false);
    m.subs.get.mockReset().mockResolvedValue(subRow());
    m.cancels.cancel.mockResolvedValue({ block: 'has_lessons' });
    const res = await call({ method: 'POST', url, body: { lessons: 8 } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'has_lessons']);
    expect(m.audit.record).not.toHaveBeenCalled();
  });
});
