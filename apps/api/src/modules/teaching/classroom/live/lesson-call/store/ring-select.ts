import { FAMILY_STUDENT_SELECT } from '@/common/push/family-readers';

/** A lesson_rings row with what its ending needs: the student's logins and the teacher's. */
export const RING_SELECT =
  'id, lesson_id, student_id, direction, caller_profile_id, state, created_at, ended_at, ' +
  `ends_at, student:students!lesson_rings_student_id_fkey(${FAMILY_STUDENT_SELECT}), ` +
  'lesson:lessons!lesson_rings_lesson_id_fkey(teacher:teachers(profile_id, display_name_ar))';

/** Who is in the room: the row's role and login, and the student of its guest link. */
export const PERSON_SELECT =
  'role, user_id, link:lesson_join_links(student_id, sent_for_student_id)';

/** The lesson with its teacher, way in and rule: its mark, and its package (a trial's own chip). */
export const LESSON_SELECT =
  'id, starts_at, ends_at, status, room_opened_at, room_ended_at, meeting_link, teacher:teachers(profile_id, display_name_ar, meeting_mode), rule:schedule_rules!lessons_rule_id_fkey(package, counted_on), lesson_students(student:students(meeting_link_override))';
