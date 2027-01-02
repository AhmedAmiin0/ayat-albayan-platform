import type { ReportedLesson, RunningGroup } from '../seat-lessons';

export interface Families {
  teacher: string;
  lesson: ReportedLesson;
  /** The package of each child, in the order of the reports. */
  packages: string[];
}

export interface Told {
  status: string;
  /** What the lesson pays its teacher; null = no row. */
  pays: string | null;
  /** [attendance, chargeable] of each child, in the order of the reports. */
  children: [string | null, boolean][];
}

/** A lesson of two families, running now, for the specs that call the api. */
export type RunningFamilies = RunningGroup;
