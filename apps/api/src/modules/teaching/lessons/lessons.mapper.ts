import {
  allowedLessonEvents,
  isClosedLesson,
  isOpenLesson,
  meetingModeOf,
  usesPlatform,
  conflictSchema,
  type Conflict,
  type LessonEvent,
  timeEditMode,
  type LessonStudentView,
  type LessonTimeEditView,
  type LessonView,
} from '@ab/schedule';
import { z } from 'zod';
import type { Role } from '@/common/auth/verify-token';
import { givenToStandIn } from './store/hand-over';
import type { LessonRow } from './store/lesson-row';
import { lessonReport, readerWindow } from './store/lesson-report';
import type { SeqMap } from './lessons.repo';
import { iso, pendingProposal } from './proposals/proposal-view';
import { isAdmin } from '@/common/auth/roles';

/** What a teacher may do to their own lesson (docs/10 §3 Guards); the rest is admin-only. */
const TEACHER_EVENTS: ReadonlySet<LessonEvent> = new Set([
  'confirm',
  'complete',
  'mark_late',
  'mark_no_show',
  'excuse',
]);

/**
 * academyAuto: settings.meeting_link_auto, the default of a teacher whose meeting_mode is null
 * (false when absent); reportMinutes and now: the report edit window (docs/46 B7, readerWindow);
 * regular: the teachers of LessonRow.stand_in_for, by id.
 */
interface ViewContext {
  role: Role | null;
  seq: SeqMap;
  regular?: ReadonlyMap<string, LessonView['teacher']>;
  academyAuto?: boolean;
  reportMinutes?: number;
  now?: Date;
}

/** Event list for the caller's role (LessonView.allowed_events). */
function eventsFor(row: Pick<LessonRow, 'status'>, role: Role | null): LessonEvent[] {
  const all = allowedLessonEvents(row.status);
  return role === 'admin' ? all : all.filter((e) => TEACHER_EVENTS.has(e));
}

/** DB row → API view (snake_case, instants ISO UTC). R-LES-01, R-LES-03, R-SCH-03. */
export function toLessonView(row: LessonRow, ctx: ViewContext): LessonView {
  const reports = readerWindow(ctx);
  const students: LessonStudentView[] = row.lesson_students
    .map((s) => ({
      id: s.student_id,
      code: s.student?.code ?? '',
      name: s.student?.name ?? '',
      tz: s.student?.tz ?? '',
      attendance: s.attendance,
      chargeable: s.chargeable,
      seq: ctx.seq.get(`${row.id}:${s.student_id}`) ?? null,
      makeup: activeMakeup(row, s.student_id),
      report: lessonReport(s.report, reports),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  return {
    id: row.id,
    rule_id: row.rule_id,
    rule_byday: row.rule?.byday ?? null,
    trial: row.rule?.package === 'trial',
    course_subscription_id: row.rule?.subscription_id ?? null,
    makeup: (row.makeup_of_id ?? null) !== null,
    makeup_of: row.original ? { id: row.original.id, starts_at: iso(row.original.starts_at) } : null,
    teacher: teacherOf(row),
    regular_teacher: regularOf(row, ctx),
    starts_at: iso(row.starts_at),
    ends_at: iso(row.ends_at),
    status: row.status,
    meeting_link: row.meeting_link,
    // The lesson's own teacher decides (a substitute's mode applies), migration 490.
    platform_classroom: usesPlatform(meetingModeOf(row.teacher?.meeting_mode), ctx.academyAuto ?? false),
    ...closedAs(row, ctx.role),
    override_reason: row.override_reason,
    confirmed_at: row.confirmed_at === null ? null : iso(row.confirmed_at),
    teacher_confirmed_at: row.teacher_confirmed_at ? iso(row.teacher_confirmed_at) : null,
    rescheduled_from_id: row.rescheduled_from_id,
    ...roomFields(row),
    students,
    allowed_events: eventsFor(row, ctx.role),
    conflicts: storedConflicts(row.conflicts),
    // A proposal on a lesson that was cancelled / held meanwhile is moot (approving would 409).
    pending_proposal: isOpenLesson(row.status) ? pendingProposal(row.proposals) : null,
    // R-SCH-11: only an admin edits a time in place; a teacher proposes (R-SCH-08) or notes it in the report.
    time_edit_mode: isAdmin(ctx) ? timeEditMode(row.status) : null,
    time_edit: timeEdit(row, ctx.role),
  };
}

/** A teacher reads that somebody else holds the lesson, never why (docs/81-hr.md §5.7). */
function closedAs(
  row: LessonRow,
  role: ViewContext['role'],
): Pick<LessonView, 'cancel_reason' | 'given_to_stand_in'> {
  if (!givenToStandIn(row)) return { cancel_reason: row.cancel_reason };
  return {
    cancel_reason: role === 'teacher' ? null : row.cancel_reason,
    given_to_stand_in: true,
  };
}

/** The lesson's teacher without meeting_mode (platform_classroom carries what it means). */
function teacherOf(row: LessonRow): LessonView['teacher'] {
  const t = row.teacher;
  return t ? { id: t.id, display_name_ar: t.display_name_ar, display_name_en: t.display_name_en, tz: t.tz } : { id: row.teacher_id, display_name_ar: '', tz: '' };
}

/** Whose lesson a stand-in holds (docs/81 §5.4), null for a lesson with its own teacher. */
const regularOf = (row: LessonRow, { regular }: ViewContext): LessonView['regular_teacher'] =>
  regular?.get(row.stand_in_for ?? '') ?? null;

/** Migration 190: room opened early and instant lesson. */
const roomFields = (row: LessonRow): Pick<LessonView, 'room_opened_at' | 'instant'> => ({
  room_opened_at: row.room_opened_at ? iso(row.room_opened_at) : null,
  instant: row.instant ?? false,
});

const wasTimes = z.object({ starts_at: z.string(), ends_at: z.string() });

/** lessons.time_edit_* → LessonView.time_edit (null when never edited or unreadable); the admin's reason stays with admins. */
function timeEdit(row: LessonRow, role: ViewContext['role']): LessonTimeEditView | null {
  const was = wasTimes.safeParse(row.time_edit_was);
  if (!row.time_edited_at || !was.success) return null;
  const { starts_at, ends_at } = was.data;
  return { at: iso(row.time_edited_at), reason: role === 'admin' ? (row.time_edit_reason ?? null) : null, was: { starts_at: iso(starts_at), ends_at: iso(ends_at) } };
}

/** The makeup booked for this student's miss: not cancelled, not moved (lessons_makeup_of_key). */
function activeMakeup(row: LessonRow, studentId: string): LessonStudentView['makeup'] {
  const m = row.makeups?.find(
    (x) => x.makeup_student_id === studentId && !isClosedLesson(x.status),
  );
  return m ? { lesson_id: m.id, starts_at: iso(m.starts_at) } : null;
}

const conflictList = z.array(conflictSchema);

/** lessons.conflicts jsonb → Conflict[] ([] when none or unreadable). */
export function storedConflicts(value: unknown): Conflict[] {
  const parsed = conflictList.safeParse(value);
  return parsed.success ? parsed.data : [];
}
