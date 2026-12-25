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
  is_test: boolean;
}

/** Who holds a lesson, and whose lesson it is. */
export interface LessonHolders {
  /** Who teaches it today; never offered as its own stand-in. */
  teacher_id: string;
  /** lessons.stand_in_for; null: the present teacher is the regular one. */
  regular_teacher_id: string | null;
}

/** What needs another teacher: one lesson, or a course with every hour it still asks for. */
export interface StandInRow extends LessonHolders {
  id: string;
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
  /** A test account, only for test students. */
  is_test: boolean;
  programs: readonly Program[];
  max_students: number | null;
  students_count: number;
  /** The weekly grid; allDayRows when teachers are always available. */
  availability: readonly WeeklyRow[];
  time_off: readonly TimeRange[];
  /** Occupying lessons of every academy week asked for, or the two counts are short. */
  lessons: readonly BusyLesson[];
  /** The students this teacher has taught before. */
  taught_student_ids: readonly string[];
}

export interface RankedStandIn {
  teacher_id: string;
  /** The lesson is this teacher's own; a stand-in holds it now. */
  is_regular: boolean;
  taught_before: boolean;
  lessons_that_day: number;
  lessons_that_week: number;
  /** One more student passes max_students: a hint for the office, not a wall. */
  over_max: boolean;
}

export interface ProposedStandIn {
  row_id: string;
  /** null: nobody fits. */
  proposed: RankedStandIn | null;
}

/** A teacher the office picked by hand for one lesson. */
export interface StandInPick {
  lesson: LessonHolders & {
    starts_at: Date;
    /** The family asked for another time and has no answer yet. */
    has_open_request: boolean;
    students: readonly Pick<StandInStudent, 'gender' | 'is_test'>[];
  };
  teacher: Pick<StandInTeacher, 'id' | 'gender' | 'status' | 'is_test'>;
}
