import type { Gender, Program, TeacherStatus } from '@ab/catalog';
import type { BusyLesson, StandInTeacher, UtcWindow, WeeklyRow } from '@ab/schedule';

export interface TeacherRow {
  id: string;
  display_name_ar: string;
  gender: Gender;
  status: TeacherStatus;
  programs: Program[];
  max_students: number | null;
  /** null: no login yet, so not a test account. */
  profile: { is_test: boolean; disabled_at: string | null } | null;
}

/** A teacher as the rules read them, and whether they can be told. */
export interface KnownTeacher extends StandInTeacher {
  has_login: boolean;
}

interface OfTeacher {
  teacher_id: string;
}
export type SlotRow = OfTeacher & WeeklyRow;
export interface SpanRow extends OfTeacher {
  starts_at: string;
  ends_at: string;
}
export interface TaughtRow {
  student_id: string;
  teacher_ids: string[];
}

/** What the rows of one question ask the database about. */
export interface TeachersAsked {
  /** Whole academy weeks, so the counts of a week are whole too. */
  span: UtcWindow;
  studentIds: readonly string[];
  /** The academy's setting: every teacher is open all day, and no working hours are read. */
  alwaysOpen: boolean;
}

/** Everything that says who is free, each kind of row read once for all teachers. */
export interface TeacherReads {
  teachers: readonly TeacherRow[];
  loads: ReadonlyMap<string, number>;
  /** null: every teacher is open all day. */
  slots: readonly SlotRow[] | null;
  timeOff: readonly SpanRow[];
  lessons: readonly (SpanRow & { id: string })[];
  /** Hours the weekly rules will still make: no lesson holds them yet. */
  pending: ReadonlyMap<string, readonly BusyLesson[]>;
  taught: readonly TaughtRow[];
}
