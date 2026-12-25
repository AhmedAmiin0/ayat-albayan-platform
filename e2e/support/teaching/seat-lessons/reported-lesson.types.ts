import type { Attendance } from '@ab/catalog';

export interface ReportedRow {
  teacher: string;
  rule?: string | null;
  status?: string;
  /** One draft report is written for each. */
  children: string[];
}

export interface ReportedLesson {
  id: string;
  /** Counted on a seat: the api then says nothing of the lesson itself. */
  seat: boolean;
  /** The draft of each child, in the order of `children`. */
  reports: { id: string; child: string }[];
}

export interface Submit {
  lesson: ReportedLesson;
  /** Whose report, by place. */
  of: number;
  attendance: Attendance;
}
