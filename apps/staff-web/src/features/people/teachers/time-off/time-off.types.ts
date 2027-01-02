/** Why the days of a draft cannot be saved: one is not there, or the last is before the first. */
export type DaysProblem = 'missing' | 'order';

/** Whose days an entry may be; an absent `readerTz` is the zone of the browser. */
export interface DayZones {
  /** The teacher's. */
  tz?: string | undefined;
  readerTz?: string | undefined;
}
