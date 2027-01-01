import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { conflict } from '@/common/http/errors';
import { SALES, stamped, STUDENT, stopApp, SUB } from './course-stop.fakes';

type App = Awaited<ReturnType<typeof stopApp>>;
const URL = `/students/${STUDENT}/course-stop`;

describe('GET /students/:id/course-stop', () => {
  let t: App;
  beforeAll(async () => {
    t = await stopApp();
  }, 60_000);
  afterAll(() => t.app.close());
  beforeEach(() => t.reset());

  it('what the sheet shows: future lessons, rules (also those without subscription_id), the money kept', async () => {
    const res = await t.call({ method: 'GET', url: `${URL}?subscriptionId=${SUB}`, token: 'sales' });
    expect(res.json()).toEqual({
      subscriptionId: SUB,
      futureLessons: 1,
      // The sheet lists the lessons it cancels.
      futureStarts: ['2026-11-18T14:00:00Z'],
      activeRules: 2,
      paid: 290,
      currency: 'SAR',
      // Sales hold no subscriptions.refund, so no refund lines.
      refund: null,
      refundUnavailable: false,
      // Cancel-only numbers for everyone who may stop: 3 x 50 x 100 % and the price.
      owe: { charged: 150, price: 400 },
      stopped: null,
    });
  });

  it('the admin (subscriptions.refund): 290 − 3 × 50 × 100 % (the default rate) = 140', async () => {
    const res = await t.call({ method: 'GET', url: `${URL}?subscriptionId=${SUB}`, token: 'admin' });
    expect(res.json().refund).toEqual({
      ...{ paid: 290, perLesson: 50, attended: 3 },
      ...{ ratePercent: 100, charged: 150, refund: 140 },
    });
  });

  it('a running rule it cannot attribute: 409 course_unattributed before the sheet opens', async () => {
    t.m.repo.plan.mockResolvedValue({ rule_ids: ['g1'], lessons: [], unattributed: true });
    const res = await t.call({ method: 'GET', url: `${URL}?subscriptionId=${SUB}`, token: 'admin' });
    expect([res.statusCode, res.json().code]).toEqual([409, 'course_unattributed']);
  });

  it('a course another student shares: 409 names who to take off first', async () => {
    const tie = { student: 'ليان', startsAt: '2026-11-18T14:00:00.000Z' };
    t.m.repo.tie.mockResolvedValue(tie);
    const res = await t.call({
      method: 'GET',
      url: `${URL}?subscriptionId=${SUB}`,
      token: 'admin',
    });
    expect([res.statusCode, res.json()]).toMatchObject([
      409,
      { code: 'course_unattributed', ...tie },
    ]);
  });

  it('shared while the sheet was open: the refused stop names them too', async () => {
    const tie = { student: 'ليان', startsAt: null };
    t.m.repo.tie.mockResolvedValue(tie);
    t.m.repo.stop.mockRejectedValue(conflict('course_unattributed'));
    const body = {
      ...{ subscriptionId: SUB, reason: 'سفر' },
      clientRequestId: '00000000-0000-4000-8000-0000000000e1',
    };
    const res = await t.call({ method: 'POST', url: URL, token: 'admin', body });
    expect([res.statusCode, res.json()]).toMatchObject([
      409,
      { code: 'course_unattributed', ...tie },
    ]);
  });

  it('a stopped package shows who / when / why and nothing left to cancel', async () => {
    t.m.repo.subscription.mockResolvedValue(stamped);
    const res = await t.call({ method: 'GET', url: `${URL}?subscriptionId=${SUB}`, token: 'admin' });
    expect(res.json()).toMatchObject({
      futureLessons: 0,
      activeRules: 0,
      stopped: { at: stamped.cancelled_at, by: SALES, reason: 'سفر' },
    });
  });

  it("no subscriptionId: the student's current package (a sales file of a student not hers)", async () => {
    const res = await t.call({ method: 'GET', url: URL, token: 'sales' });
    expect([res.statusCode, res.json().subscriptionId]).toEqual([200, SUB]);
    expect(t.m.repo.current).toHaveBeenCalledWith(STUDENT);
    expect(t.m.repo.subscription).not.toHaveBeenCalled();
  });
});
