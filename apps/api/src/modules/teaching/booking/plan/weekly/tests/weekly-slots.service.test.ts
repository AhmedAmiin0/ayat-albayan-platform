import { allDayRows } from '@ab/schedule';
import { RIYADH_TZ } from '@ab/time';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { NOW, query, setup, timeOn, timesOn } from './weekly-slots.fakes';

const HALF_HOURS = 48;
const two = (n: number) => String(n).padStart(2, '0');
/** Every half-hour from `from` to `to` o'clock, both kept. */
const evening = (from: number, to: number) =>
  Array.from({ length: (to - from) * 2 + 1 }, (_, i) => {
    const minute = from * 60 + i * 30;
    return `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
  });
const outsideOn = (date: string) => [{ date, kinds: ['outside_availability'] }];

describe('WeeklySlotsService: each weekday’s times over the weeks of the course', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(NOW), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('free every week; the hours move with Cairo’s clock change; days off have none', async () => {
    const res = await setup().service.weekly(query());
    expect(res).toMatchObject({ from: '2026-10-25', to: '2026-11-08', teacher_tz: 'Africa/Cairo' });
    expect([res.server_now, res.step_min]).toEqual(['2026-10-24T08:00:00.000Z', 30]);
    expect(timesOn(res, 0).map((t) => t.time)).toEqual(evening(16, 22));
    expect(timeOn(res, 0, '16:00')?.busy).toEqual(outsideOn('2026-11-01'));
    expect(timeOn(res, 0, '19:00')?.busy).toEqual([]);
    expect(timeOn(res, 0, '22:00')?.busy).toEqual(outsideOn('2026-10-25'));
    expect(timeOn(res, 2, '21:30')?.busy).toEqual(outsideOn('2026-10-27'));
    expect([1, 3, 4, 5, 6].map((weekday) => timesOn(res, weekday))).toEqual([[], [], [], [], []]);
  });

  it('`from` is raised to the server’s today, and today’s passed starts are dropped', async () => {
    vi.setSystemTime(new Date('2026-10-27T15:00:00Z')); // Tue 18:00 Riyadh
    const res = await setup().service.weekly(query({ from: '2026-10-20', weeks: 1 }));
    expect([res.from, res.to]).toEqual(['2026-10-27', '2026-11-03']);
    expect(timesOn(res, 2).map((t) => t.time)).toEqual(evening(18.5, 21));
    expect(timesOn(res, 0).map((t) => t.time)).toEqual(evening(17, 22));
  });

  it('404 teacher_not_found, and nothing else is read', async () => {
    const { service, queries, availability } = setup();
    queries.teacher.mockResolvedValue(null);
    const failed = await service.weekly(query()).catch((e: unknown) => e);
    expect(errorCode(failed)).toBe('teacher_not_found');
    expect(availability.bookableSlots).not.toHaveBeenCalled();
  });

  it('teachers always available: 48 half-hours every day, in Riyadh and in Cairo', async () => {
    for (const tz of ['Asia/Riyadh', 'Africa/Cairo']) {
      const { service, availability } = setup();
      availability.bookableSlots.mockResolvedValue(allDayRows(RIYADH_TZ));
      const res = await service.weekly(query({ tz, weeks: 1 }));
      expect(res.days.map((d) => d.times.length)).toEqual(Array(7).fill(HALF_HOURS));
      expect(res.days.every((d) => d.times.every((t) => t.busy.length === 0))).toBe(true);
    }
  });

  it('an asked step wins: 60 min gives 24 starts a day', async () => {
    const { service, availability } = setup();
    availability.bookableSlots.mockResolvedValue(allDayRows(RIYADH_TZ));
    const res = await service.weekly(query({ stepMin: 60, weeks: 1 }));
    const wednesday = timesOn(res, 3);
    expect([res.step_min, wednesday.length, wednesday[1]?.time]).toEqual([60, 24, '01:00']);
  });
});
