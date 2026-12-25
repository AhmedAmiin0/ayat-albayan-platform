import { countsOnPackage } from '@ab/schedule';
import type { FamilyStudent } from '@/common/push/family-readers';
import type { AttendLesson, AttendRow, AttendStudent, ParticipantRow } from './lesson-attend.types';

// LessonAttendRepo's rows → the plan's lessons (docs/76 §5 «Answered»).

const NEVER_MOVED = Number.NEGATIVE_INFINITY;

const enteredSince = (p: ParticipantRow, since: number): boolean =>
  p.entered_at !== null && Date.parse(p.entered_at) >= since;

const stillInside = (p: ParticipantRow): boolean => p.entered_at !== null && p.left_at === null;

/**
 * edit_lesson_time keeps the room's rows: an entry before the move answers the new time only while
 * that person is still inside (never ring someone in the room, docs/76 §2 anti-goals).
 */
const answers = (p: ParticipantRow, since: number): boolean =>
  enteredSince(p, since) || stillInside(p);

const isTeacher = (p: ParticipantRow): boolean => p.role === 'teacher';

/** Any family request, even one staff rejected, is their answer (docs/76 §5). */
const fromFamily = (p: AttendRow['proposals'][number]): boolean => p.requested_by === 'family';

/** A link made for the student, or one staff sent for them (JoinLinkService). */
const linkStudent = (p: ParticipantRow): string | null | undefined =>
  p.link?.student_id ?? p.link?.sent_for_student_id;

/** The student's own login, their guardian's, or a guest link of theirs. */
function isStudentIn(s: FamilyStudent, p: ParticipantRow): boolean {
  const logins = [s.profile_id, s.guardian?.profile_id].filter((id) => id !== null);
  const byLogin = p.user_id !== null && logins.includes(p.user_id);
  return byLogin || linkStudent(p) === s.id;
}

const present = (link: { student: FamilyStudent | null }): FamilyStudent[] =>
  link.student ? [link.student] : [];

/** A group course's lesson stays one while a single student sits in it. */
const isGroup = (row: AttendRow): boolean =>
  row.lesson_students.length > 1 || !countsOnPackage(row.rule);

export function attendLessonOf(row: AttendRow): AttendLesson {
  const since = row.time_edited_at === null ? NEVER_MOVED : Date.parse(row.time_edited_at);
  const inside = row.participants.filter((p) => answers(p, since));
  const students: AttendStudent[] = row.lesson_students.flatMap(present).map((s) => ({
    ...s,
    entered: inside.some((p) => isStudentIn(s, p)),
  }));
  return {
    id: row.id,
    starts_at: row.starts_at,
    status: row.status,
    group: isGroup(row),
    teacher: row.teacher,
    teacher_confirmed_at: row.teacher_confirmed_at,
    teacher_entered: inside.some(isTeacher),
    family_acted: row.proposals.some(fromFamily),
    students,
  };
}
