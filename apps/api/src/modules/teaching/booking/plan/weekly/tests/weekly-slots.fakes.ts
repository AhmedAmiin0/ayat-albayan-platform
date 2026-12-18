import { weeklySlotsQuerySchema } from '@ab/shared';
import type { WeeklySlotsQuery, WeeklySlotsResponse } from '@ab/shared';
import { fakeContext, IDS } from '@/modules/teaching/booking/booking.fakes';
import type { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { WeeklySlotsService } from '@/modules/teaching/booking/plan/weekly';

// The fakes' GRID: Sun + Tue 16:00–22:00 Cairo. Cairo is +3 until 30 Oct 2026, then +2, so in
// Riyadh (+3) the hours are 16:00–22:00 on 25/27 Oct and 17:00–23:00 on 1/3 Nov.

/** Sat 24 Oct 2026 11:00 Riyadh. */
export const NOW = '2026-10-24T08:00:00Z';

export const query = (over: object = {}): WeeklySlotsQuery =>
  weeklySlotsQuerySchema.parse({
    teacherId: IDS.teacher,
    durationMin: 45,
    tz: 'Asia/Riyadh',
    from: '2026-10-25',
    weeks: 2,
    ...over,
  });

export function setup() {
  const deps = fakeContext();
  const service = new WeeklySlotsService(deps.queries as unknown as BookingRepo, deps.context);
  return { ...deps, service };
}

export const timesOn = (res: WeeklySlotsResponse, weekday: number) =>
  res.days.find((d) => d.weekday === weekday)?.times ?? [];

export const timeOn = (res: WeeklySlotsResponse, weekday: number, time: string) =>
  timesOn(res, weekday).find((t) => t.time === time);

export const span = (from: string, to: string) => {
  return { starts_at: new Date(from), ends_at: new Date(to) };
};
