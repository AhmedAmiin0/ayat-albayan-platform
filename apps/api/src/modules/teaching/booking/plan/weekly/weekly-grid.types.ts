import type { ConflictKind, Occurrence } from '@ab/schedule';
import type { WeeklyBusyDate } from '@ab/shared';

export interface WeekStartsInput {
  /** The first local day in `tz`, never before today there. */
  from: string;
  weeks: number;
  /** The course zone: every start is a wall time of its clock. */
  tz: string;
  stepMin: number;
  durationMin: number;
  /** The server's now: a start at or before it is left out. */
  now: Date;
}

/** One start of the grid with the local day and wall time it was made from. */
export interface WeekStart extends Occurrence {
  date: string;
  weekday: number;
  time: string;
}

/** Each start instant (ISO) and the kinds that block it, each once. */
export type KindsByStart = ReadonlyMap<string, ReadonlySet<ConflictKind>>;

/** One weekday and time over every week of the read. */
export interface WeekSlot {
  weekday: number;
  time: string;
  starts: number;
  busy: WeeklyBusyDate[];
}
