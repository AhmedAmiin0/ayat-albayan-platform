import type { Json } from '@ab/db';
import type { Attendance, LessonStatus, PackageSize, ReportStatus } from '@ab/catalog';

const LESSON_COLUMNS =
  'id, rule_id, teacher_id, starts_at, ends_at, status, meeting_link, cancel_reason, override_reason, confirmed_at, teacher_confirmed_at, rescheduled_from_id, makeup_of_id, conflicts, time_edited_at, time_edit_reason, time_edit_was, room_opened_at, room_ended_at, instant' as const;
const LESSON_EMBEDS =
  'teacher:teachers(id, display_name_ar, display_name_en, tz, meeting_mode), rule:schedule_rules!lessons_rule_id_fkey(byday, package, subscription_id, meeting_link, counted_on), lesson_students(student_id, attendance, chargeable, counted, student:students(id, code, name, tz, meeting_link_override), report:lesson_reports(id, status, submitted_at, sent_at)), proposals:lesson_proposals!lesson_proposals_lesson_id_fkey(id, proposed_starts_at, note, status, created_at, requested_by), original:makeup_of_id(id, starts_at), makeups:lessons!makeup_of_id(id, starts_at, status, makeup_student_id)' as const;
/** Whose lesson it is, and the row that took its place (givenToStandIn). */
const LESSON_HOLDERS =
  'stand_in_for, moved_to:lessons!rescheduled_from_id(teacher_id, stand_in_for)' as const;

/** One select for every lesson view: the row, its teacher and its students. */
export const LESSON_SELECT = `${LESSON_COLUMNS}, ${LESSON_EMBEDS}, ${LESSON_HOLDERS}` as const;

/** What LESSON_SELECT returns (structural, so fakes in tests stay small). */
export type LessonRow = {
  id: string;
  rule_id: string | null;
  teacher_id: string;
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  meeting_link: string | null;
  cancel_reason: string | null;
  override_reason: string | null;
  confirmed_at: string | null;
  /** docs/46 D1 teacher attendance confirmation (migration 20261111000200); optional in fakes. */
  teacher_confirmed_at?: string | null;
  rescheduled_from_id: string | null;
  /** The regular teacher while another one holds it, and what took its place; optional in fakes. */
  stand_in_for?: string | null;
  moved_to?: { teacher_id: string; stand_in_for?: string | null }[];
  /** Migration 190: the room opened early, and an instant lesson; optional in test fakes. */
  room_opened_at?: string | null;
  /** End for everyone stamp (migration 20261117100100); optional in test fakes. */
  room_ended_at?: string | null;
  instant?: boolean;
  /** The missed lesson this makeup booking replaces (R-SCH-10); optional in test fakes. */
  makeup_of_id?: string | null;
  /** The missed lesson a makeup replaces, and the makeups booked for this lesson's misses (one per student). */
  original?: { id: string; starts_at: string } | null;
  makeups?: { id: string; starts_at: string; status: LessonStatus; makeup_student_id: string | null }[];
  /** Clashes stored when the daily job / extend generated it (Conflict[] as jsonb), or null. */
  conflicts: Json | null;
  /** The last in-place time edit (R-SCH-11, migration 174) and the time it replaced; optional in test fakes. */
  time_edited_at?: string | null;
  time_edit_reason?: string | null;
  time_edit_was?: Json | null;
  /** meeting_mode: teachers.meeting_mode (migration 490), null = the academy default; optional in test fakes. */
  teacher: { id: string; display_name_ar: string; display_name_en: string | null; tz: string; meeting_mode?: string | null } | null;
  /**
   * Rule days (kept by a series reschedule, R-SCH-07), package (R-SCH-09), its own link and what
   * its lessons are counted on (countsOnPackage).
   */
  rule?: {
    byday: number[];
    package?: PackageSize | null;
    subscription_id?: string | null;
    meeting_link?: string | null;
    counted_on?: string;
  } | null;
  lesson_students: {
    student_id: string;
    attendance: Attendance | null;
    chargeable: boolean;
    /** false: a free place (R-SCH-13); optional in test fakes. */
    counted?: boolean;
    /** code is a generated column, typed nullable by the generator; never null in practice. */
    student: {
      id: string;
      code: string | null;
      name: string;
      tz: string;
      meeting_link_override?: string | null;
    } | null;
    /**
     * The student's lesson report (one per lesson and student); optional in test fakes, and so are
     * its first submit and family send (docs/46 B7).
     */
    report?: {
      id: string; status: ReportStatus; submitted_at?: string | null; sent_at?: string | null;
    } | null;
  }[];
  /** The teacher's or the family's reschedule proposals (R-SCH-08); at most one is pending. */
  proposals: {
    id: string;
    proposed_starts_at: string;
    note: string | null;
    status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
    created_at: string;
    /** 'teacher' | 'family'; absent in older test fakes (the teacher's). */
    requested_by?: string;
  }[];
};

export const studentIdsOf = (row: LessonRow): string[] => row.lesson_students.map((s) => s.student_id);
