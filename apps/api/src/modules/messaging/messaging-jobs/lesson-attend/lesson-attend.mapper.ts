import type { FamilyStudent } from '@/common/push/family-readers';
import type { AttendLesson, AttendRow, AttendStudent, ParticipantRow } from './lesson-attend.types';

// LessonAttendRepo's rows → the plan's lessons (docs/76 §5 «Answered»).

const inRoom = (p: ParticipantRow): boolean => p.entered_at !== null;

const isTeacherIn = (p: ParticipantRow): boolean => inRoom(p) && p.role === 'teacher';

/** Any family request, even one staff rejected, is their answer (docs/76 §5). */
const fromFamily = (p: AttendRow['proposals'][number]): boolean => p.requested_by === 'family';

/** The student's own login, their guardian's, or a guest link made for them. */
function isStudentIn(s: FamilyStudent, p: ParticipantRow): boolean {
  const logins = [s.profile_id, s.guardian?.profile_id].filter((id) => id !== null);
  const byLogin = p.user_id !== null && logins.includes(p.user_id);
  return inRoom(p) && (byLogin || p.link?.student_id === s.id);
}

const present = (link: { student: FamilyStudent | null }): FamilyStudent[] =>
  link.student ? [link.student] : [];

export function attendLessonOf(row: AttendRow): AttendLesson {
  const students: AttendStudent[] = row.lesson_students.flatMap(present).map((s) => ({
    ...s,
    entered: row.participants.some((p) => isStudentIn(s, p)),
  }));
  return {
    id: row.id,
    starts_at: row.starts_at,
    status: row.status,
    group: row.lesson_students.length > 1,
    teacher: row.teacher,
    teacher_confirmed_at: row.teacher_confirmed_at,
    teacher_entered: row.participants.some(isTeacherIn),
    family_acted: row.proposals.some(fromFamily),
    students,
  };
}
