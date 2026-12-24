import type { LastDayState } from './last-day.schemas';

/** The server's «now» and the academy's zone: together they say which day it is. */
export interface AcademyClock {
  now: Date;
  tz: string;
}

export interface LastDay {
  state: LastDayState;
  /** 0 on the last day, negative after it; null without one. */
  days_left: number | null;
}
