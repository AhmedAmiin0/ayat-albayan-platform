import type { FamilyStudent } from '@/common/push/family-readers';
import type { ParticipantRow } from './room-inside.types';

// Who is in a lesson's room, from its classroom_participants rows: the attend rings (docs/76 §5)
// and the ring from the room (docs/76 §9) never ring someone already inside.

export const stillInside = (p: ParticipantRow): boolean =>
  p.entered_at !== null && p.left_at === null;

/** A link made for the student, or one staff sent for them (JoinLinkService). */
const linkStudent = (p: ParticipantRow): string | null | undefined =>
  p.link?.student_id ?? p.link?.sent_for_student_id;

/** The student's own login, their guardian's, or a guest link of theirs. */
export function isStudentIn(s: FamilyStudent, p: ParticipantRow): boolean {
  const logins = [s.profile_id, s.guardian?.profile_id].filter((id) => id !== null);
  const byLogin = p.user_id !== null && logins.includes(p.user_id);
  return byLogin || linkStudent(p) === s.id;
}
