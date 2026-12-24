import type { Gender, Program, TeacherStatus } from '@ab/catalog';
import type { BusyLesson } from '../conflicts/conflicts';
import type { TimeRange, WeeklyRow } from '../free-slots';
import type { Occurrence } from '../occurrences';

export interface StandInStudent {
  id: string;
  /** null: nobody entered it. */
  gender: Gender | null;
  /** The family's wish, students.teacher_gender_pref; null = none. */
  teacher_gender_pref: Gender | null;
}

/** What needs another teacher: one lesson, or a course with every hour it still asks for. */
export interface StandInRow {
  id: string;
  /** Who teaches it today; never proposed for it. */
  teacher_id: string;
  /** The programmes of its students. */
  programs: readonly Program[];
  students: readonly StandInStudent[];
  /** The next lesson first. */
  hours: readonly [Occurrence, ...Occurrence[]];
}

/** A teacher and the rows that say whether they are free (the caller loads them). */
export interface StandInTeacher {
  id: string;
  name: string;
  gender: Gender;
  status: TeacherStatus;
  programs: readonly Program[];
  max_students: number | null;
  students_count: number;
  /** The weekly grid; allDayRows when teachers are always available. */
  availability: readonly WeeklyRow[];
  time_off: readonly TimeRange[];
  /** Occupying lessons of every local day asked for, or lessons_that_day is short. */
  lessons: readonly BusyLesson[];
  /** The students this teacher has taught before. */
  taught_student_ids: readonly string[];
}

export interface RankedStandIn {
  teacher_id: string;
  taught_before: boolean;
  lessons_that_day: number;
  /** One more student passes max_students: a hint for the office, not a wall. */
  over_max: boolean;
}

export interface ProposedStandIn {
  row_id: string;
  /** null: nobody fits. */
  proposed: RankedStandIn | null;
}
