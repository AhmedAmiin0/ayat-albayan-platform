import { sameDays } from '@ab/shared';
import { courseChangeSchema } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { changeBody, currentPicks, picksReady } from './change-body';
import { COURSE, MON, NOW, SUN, WED } from './change-fixture';

const REQ = '11111111-2222-4333-8444-555555555555';

describe('«تغيير أيام الحلقات»: picks and body (owner 2026-10-18)', () => {
  const ats = (course: typeof COURSE, now: string) =>
    currentPicks(course, new Date(now)).map((p) => p.at);

  it('prefills the current days in their first future week, in the course zone, each with its time', () => {
    expect(currentPicks(COURSE, new Date(NOW))).toEqual([
      { at: SUN, weekday: 0, startTimeLocal: '17:00' },
      { at: WED, weekday: 3, startTimeLocal: '19:30' },
    ]);
    // Sunday 18:00 Riyadh: this Sunday's 17:00 has passed, so Sunday moves on a week.
    expect(ats(COURSE, '2026-10-04T15:00:00.000Z')).toEqual([WED, '2026-10-11T14:00:00.000Z']);
  });

  it('a course booked ahead (a renewal) opens on its own first week, never before it', () => {
    const ahead = { ...COURSE, startsOn: '2026-10-25', opensOn: '2026-10-25', running: false };
    expect(ats(ahead, NOW)).toEqual(['2026-10-25T14:00:00.000Z', '2026-10-28T16:30:00.000Z']);
  });

  it('a pending change (latest set from Wed 7 Oct): the unchanged picks start on it, the server’s no_change', () => {
    const pending = { ...COURSE, startsOn: '2026-10-07' };
    const prefilled = currentPicks(pending, new Date(NOW));
    expect(prefilled.map((p) => p.at)).toEqual([WED, '2026-10-11T14:00:00.000Z']);
    const body = changeBody({
      course: pending,
      picks: prefilled.map((p) => p.at),
      prefilled,
      requestId: REQ,
    });
    expect(body?.startsOn).toBe('2026-10-07');
    expect(body && sameDays(body, pending.days)).toBe(true);
  });

  it('needs one up to the plan’s days a week; a custom count at least one', () => {
    expect(picksReady(COURSE, [])).toBe(false);
    expect(picksReady(COURSE, [SUN])).toBe(true);
    expect(picksReady(COURSE, [SUN, WED])).toBe(true);
    expect(picksReady(COURSE, [MON, SUN, WED])).toBe(false);
    expect(picksReady({ perWeek: null }, [SUN])).toBe(true);
    expect(picksReady({ perWeek: null }, [])).toBe(false);
  });

  it('builds a valid body: the earliest pick first, the other day’s own time, the request id', () => {
    const body = changeBody({ course: COURSE, picks: [WED, MON], requestId: REQ });
    expect(body).toEqual({
      subscriptionId: COURSE.subscriptionId,
      byday: [1, 3],
      startTimeLocal: '18:00',
      startsOn: '2026-10-05',
      startsAt: MON,
      dayTimes: [{ weekday: 3, startTimeLocal: '19:30' }],
      clientRequestId: REQ,
    });
    expect(courseChangeSchema.safeParse(body).success).toBe(true);
  });

  it('a still-prefilled pick keeps its day’s own time in the body (DST-safe)', () => {
    // A synthetic prefilled Sunday whose instant reads 18:00 while the course's time is 17:00.
    const shifted = { at: '2026-10-04T15:00:00.000Z', weekday: 0, startTimeLocal: '17:00' };
    const body = changeBody({
      course: COURSE,
      picks: [shifted.at, WED],
      prefilled: [shifted],
      requestId: REQ,
    });
    expect(body).toMatchObject({
      byday: [0, 3],
      startTimeLocal: '17:00',
      dayTimes: [{ weekday: 3, startTimeLocal: '19:30' }],
    });
  });

  it('carries the admin’s override reason; nothing picked = no body', () => {
    expect(changeBody({ course: COURSE, picks: [SUN], requestId: REQ, override: 'طلب ولي الأمر' })?.override).toEqual({ reason: 'طلب ولي الأمر' });
    expect(changeBody({ course: COURSE, picks: [], requestId: REQ })).toBeNull();
  });
});
