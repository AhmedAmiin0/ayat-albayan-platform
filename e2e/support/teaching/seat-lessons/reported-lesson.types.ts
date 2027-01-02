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
  /** Counted on a seat, never on a package. */
  seat: boolean;
  /** Of a group or of several families: the api then says nothing of the lesson itself. */
  ownOnly: boolean;
  /** The draft of each child, in the order of `children`. */
  reports: { id: string; child: string }[];
}

export interface Submit {
  lesson: ReportedLesson;
  /** Whose report, by place. */
  of: number;
  attendance: Attendance;
  /** The login that sends it; nobody when left out. */
  actor?: string;
  /** What else the form says, by column of lesson_reports. */
  form?: Record<string, string>;
  /** The version the form was opened at, when it is not the one of now. */
  opened?: number;
  /** The status the api read, when the lesson has moved on since. */
  read?: string;
}
