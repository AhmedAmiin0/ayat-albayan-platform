import type { Gender, LessonStatus, Program } from '@ab/catalog';
import type { StandInRow, StandInStudent } from '@ab/schedule';

/** A student of a lesson that needs another teacher. */
export interface AskedStudent extends StandInStudent {
  name: string;
  program: Program;
  guardian_id: string | null;
}

/** One lesson as the stand-in rules read it: who holds it, whose it is and who is in it. */
export interface AskedLesson extends Pick<StandInRow, 'teacher_id' | 'regular_teacher_id'> {
  id: string;
  status: LessonStatus;
  starts_at: Date;
  ends_at: Date;
  /** Of the teacher who holds it. */
  teacher_has_login: boolean;
  students: readonly AskedStudent[];
  /** The time the family asked for, without an answer yet. */
  asked_time: string | null;
}

/** What ASKED_SELECT returns. */
export interface AskedLessonRow {
  id: string;
  teacher_id: string;
  stand_in_for: string | null;
  teacher: { profile: { disabled_at: string | null } | null };
  status: LessonStatus;
  starts_at: string;
  ends_at: string;
  lesson_students: {
    student: {
      id: string;
      name: string;
      guardian_id: string | null;
      gender: Gender | null;
      program: Program;
      teacher_gender_pref: Gender | null;
      is_test: boolean;
    };
  }[];
  proposals: { proposed_starts_at: string; status: string; requested_by: string }[];
}
