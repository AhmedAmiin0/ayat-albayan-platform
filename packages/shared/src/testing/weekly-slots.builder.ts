import type {
  WeeklyBusyDate,
  WeeklySlotsResponse,
  WeeklyTime,
} from '../schedule/booking/weekly-slots.schemas';

// GET /booking/weekly-slots for the web and mobile tests and showcases: a teacher free on every
// half hour of every weekday in Riyadh unless a test makes a time busy or narrows a day.

const HALF_HOURS = Array.from({ length: 48 }, (_, i) =>
  [String(Math.floor(i / 2)).padStart(2, '0'), i % 2 === 0 ? '00' : '30'].join(':'),
);

const BASE: WeeklySlotsResponse = {
  server_now: '2026-10-01T06:00:00.000Z',
  from: '2026-10-01',
  to: '2026-10-29',
  teacher_tz: 'Asia/Riyadh',
  step_min: 30,
  days: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
    weekday,
    times: HALF_HOURS.map((time) => ({ time, busy: [] })),
  })),
};

export class WeeklyReadBuilder {
  private read: WeeklySlotsResponse = BASE;

  /** That weekday's time clashes with the teacher's other lessons on these dates. */
  busy(weekday: number, time: string, dates: readonly string[]): this {
    const busy: WeeklyBusyDate[] = dates.map((date) => ({ date, kinds: ['teacher_busy'] }));
    return this.day(weekday, (times) =>
      times.map((one) => (one.time === time ? { time, busy } : one)),
    );
  }

  /** The teacher works only these times on that weekday. */
  only(weekday: number, kept: readonly string[]): this {
    return this.day(weekday, (times) => times.filter((one) => kept.includes(one.time)));
  }

  with(over: Partial<WeeklySlotsResponse>): this {
    this.read = { ...this.read, ...over };
    return this;
  }

  build(): WeeklySlotsResponse {
    return this.read;
  }

  private day(weekday: number, edit: (times: WeeklyTime[]) => WeeklyTime[]): this {
    const days = this.read.days.map((one) =>
      one.weekday === weekday ? { weekday, times: edit(one.times) } : one,
    );
    this.read = { ...this.read, days };
    return this;
  }
}

export const aWeeklyRead = (): WeeklyReadBuilder => new WeeklyReadBuilder();
