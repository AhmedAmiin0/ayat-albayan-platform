import type { WeeklySlotsResponse } from '@ab/shared';
import { addCalendarDays } from '@ab/time';

// Tests and showcases only: GET …/weekly-slots answers built from a few seeds.

/** Saturday 3 Oct 2026, the first lesson's day in every fixture. */
export const WEEKLY_FROM = '2026-10-03';

export interface WeeklySeed {
  /** 0 = Sunday. */
  weekday: number;
  time: string;
  /** The dates this time clashes on; none = free every week. */
  busy?: readonly string[];
}

const busyOf = (seed: WeeklySeed) =>
  (seed.busy ?? []).map((date) => ({ date, kinds: ['teacher_busy' as const] }));

/** Each weekday with its seeded times in clock order; read from WEEKLY_FROM for 12 weeks. */
export function weeklyRead(
  seeds: readonly WeeklySeed[],
  teacherTz = 'Asia/Riyadh',
): WeeklySlotsResponse {
  const days = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
    weekday,
    times: seeds
      .filter((seed) => seed.weekday === weekday)
      .toSorted((a, b) => a.time.localeCompare(b.time))
      .map((seed) => ({ time: seed.time, busy: busyOf(seed) })),
  }));
  const to = addCalendarDays(WEEKLY_FROM, 12 * 7);
  const server_now = '2026-10-01T09:00:00.000Z';
  return { server_now, from: WEEKLY_FROM, to, teacher_tz: teacherTz, step_min: 30, days };
}

/** Sunday and Wednesday afternoons and evenings; Sunday 17:30 is busy on two later Sundays. */
export const WEEKLY_SEEDS: readonly WeeklySeed[] = [
  { weekday: 0, time: '13:00' },
  { weekday: 0, time: '16:00' },
  { weekday: 0, time: '17:00' },
  { weekday: 0, time: '17:30', busy: ['2026-10-18', '2026-11-01'] },
  { weekday: 3, time: '18:00' },
  { weekday: 3, time: '19:30' },
  { weekday: 3, time: '22:30' },
];
