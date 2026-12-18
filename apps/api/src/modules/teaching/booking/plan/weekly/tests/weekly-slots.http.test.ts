import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  outsideApp,
  S1,
  S2,
  TEACHER,
} from '@/modules/teaching/booking/plan/tests/outside-hours.http.fakes';

const READ = {
  server_now: '2026-12-18T08:00:00.000Z',
  from: '2026-12-20',
  to: '2027-02-14',
  teacher_tz: 'Africa/Cairo',
  step_min: 30,
  days: [{ weekday: 0, times: [{ time: '17:00', busy: [] }] }],
};
const BASE = `weekly-slots?teacherId=${TEACHER}&durationMin=45&tz=Asia%2FRiyadh`;
const grid = (weeks: number | string) => `${BASE}&from=2026-12-20&weeks=${weeks}`;

describe('GET weekly-slots (the lesson days picker, docs/75): who reads it, what it takes', () => {
  let rig: Awaited<ReturnType<typeof outsideApp>>;
  beforeAll(async () => {
    rig = await outsideApp();
  }, 60_000);
  afterAll(() => rig.app.close());
  beforeEach(() => {
    rig.reset();
    rig.weekly.weekly.mockResolvedValue(READ);
  });

  it('admin reads /booking/weekly-slots: the course zone, first day and weeks', async () => {
    const res = await rig.call({ url: `/booking/${grid(8)}&studentIds=${S1}`, token: 'admin' });
    expect([res.statusCode, res.json()]).toEqual([200, READ]);
    const asked = { teacherId: TEACHER, tz: 'Asia/Riyadh', from: '2026-12-20', weeks: 8 };
    expect(rig.weekly.weekly).toHaveBeenCalledWith(
      expect.objectContaining({ ...asked, durationMin: 45, studentIds: [S1] }),
    );
  });

  it('400 validation_failed past 28 weeks, at 0, without a first day; nothing read', async () => {
    for (const weeks of [29, 0, 'x']) {
      const res = await rig.call({ url: `/booking/${grid(weeks)}`, token: 'admin' });
      expect([res.statusCode, res.json().message]).toEqual([400, 'validation_failed']);
    }
    const dayless = await rig.call({ url: `/booking/${BASE}&weeks=4`, token: 'admin' });
    expect(dayless.statusCode).toBe(400);
    expect((await rig.call({ url: `/booking/${grid(28)}`, token: 'admin' })).statusCode).toBe(200);
    expect(rig.weekly.weekly).toHaveBeenCalledTimes(1);
  });

  it('sales reads /sales/booking/weekly-slots for her own student only', async () => {
    const sales = (student: string) =>
      rig.call({ url: `/sales/booking/${grid(8)}&studentIds=${student}`, token: 'sales' });
    const own = await sales(S1);
    expect([own.statusCode, own.json()]).toEqual([200, READ]);
    const foreign = await sales(S2);
    expect([foreign.statusCode, foreign.json().code]).toEqual([403, 'not_your_student']);
    expect(rig.weekly.weekly).toHaveBeenCalledTimes(1);
  });

  it('a teacher or a guardian is 403 on both reads', async () => {
    for (const url of [`/booking/${grid(8)}`, `/sales/booking/${grid(8)}`]) {
      for (const token of ['teacher', 'guardian']) {
        expect((await rig.call({ url, token })).statusCode).toBe(403);
      }
    }
    expect(rig.weekly.weekly).not.toHaveBeenCalled();
  });
});
