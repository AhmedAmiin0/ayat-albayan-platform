import type { Attendance } from '@ab/catalog';

/** A lesson of a group course, running now, with two children on it. */
export interface RunningGroup {
  token: string;
  lesson: string;
  first: string;
  second: string;
}

export interface GroupOutcome {
  status: string;
  /** Each child's own row, by student id. */
  children: Record<string, { attendance: Attendance | null; chargeable: boolean }>;
  /** What the lesson pays its teacher; null = no row. */
  pays: string | null;
}
