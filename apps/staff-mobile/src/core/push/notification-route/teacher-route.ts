import type { PushKind } from '@ab/catalog';
import type { Can } from '@ab/mobile-kit';
import { canOpen } from '@/core/auth/route-permissions';
import { pushKind, pushLessonRoom, pushStudentId, pushThreadRef } from '@/core/push/push-data';

const TEACHER_TODAY = '/teacher/today';

/** A family's message in a student channel (docs/31 §2) opens that student's chat. */
const toTeacherChannel = (data: unknown) => {
  const student = pushStudentId(data);
  return student ? `/teacher/messages/${student}` : '/teacher/messages';
};

const toTeacherThread = (data: unknown, can: Can) => {
  if (!canOpen(can, 'chats')) return TEACHER_TODAY;
  const ref = pushThreadRef(data);
  return ref ? `/teacher/chats/${ref}` : '/teacher/chats';
};

/**
 * The teacher tree's own routes: a message → that chat by its ref (Today without inbox.read);
 * a new student → her calendar (the new lesson is on it); a report → her reports; a meeting
 * invite → her meetings; anything about a lesson or a package → Today. Never an admin URL.
 */
const TEACHER_ROUTES: Record<PushKind, (data: unknown, can: Can) => string> = {
  new_lead: toTeacherThread,
  new_message: toTeacherThread,
  reminder_failed: toTeacherThread,
  lesson_needs_confirmation: () => TEACHER_TODAY,
  report_submitted: () => '/teacher/reports',
  payment_due: () => TEACHER_TODAY,
  new_student: () => '/teacher/schedule',
  meeting_invite: () => '/teacher/more/meetings',
  // Admins only (settings.read); never sent to a teacher.
  google_sync_alert: () => TEACHER_TODAY,
  channel_message: (data) => toTeacherChannel(data),
  commission_earned: () => TEACHER_TODAY,
  // A schedule change: her schedule, where the lesson moved or went.
  lesson_rescheduled: () => '/teacher/schedule',
  lesson_cancelled: () => '/teacher/schedule',
  course_paused: () => '/teacher/schedule',
  course_resumed: () => '/teacher/schedule',
  // Admins and assistants only; never sent to a teacher.
  payment_received: () => TEACHER_TODAY,
  lesson_attend_ask: () => TEACHER_TODAY,
  lesson_attend_ring: () => TEACHER_TODAY,
  lesson_call: (data) => pushLessonRoom(data) ?? TEACHER_TODAY,
  lesson_call_missed: (data) => pushLessonRoom(data) ?? TEACHER_TODAY,
  inbox_mention: toTeacherThread,
  // Admins only (automation.manage); never sent to a teacher.
  automation_stopped: () => TEACHER_TODAY,
  app_update_required: () => TEACHER_TODAY,
};

/** The teacher screen a tapped push opens; null for anything that is not one of our pushes. */
export function teacherRouteFor(data: unknown, can: Can = () => true): string | null {
  const kind = pushKind(data);
  return kind ? TEACHER_ROUTES[kind](data, can) : null;
}
