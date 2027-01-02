import { joinNames, lessonWhenText, type OutboundTemplate } from '@ab/shared';
import type { BookingKind } from '@ab/schedule';
import { ar } from '@/common/infra/i18n/server-text';
import type { PushTarget } from '@/common/push/push.service';
import { queuedRow, type QueuedMessage } from '@/modules/messaging/reminders/queued-row';
import { staffReachable, type StaffOnRecord } from '@/modules/messaging/reminders/plan/staff-reachable';
import { teacherLessonCrm, teacherLessonV3, teacherLessonV4 } from '@/modules/messaging/reminders';
import { alertBell, changeSuffix } from './teacher-alert.bell';
import type { PlaceChanged } from './teacher-alert.types';
import type { TeacherLessonTokens } from '@/modules/teaching/lesson-links';

// R-NOT-03: after a booking, the teacher hears about the new student in the bell
// (always) and on WhatsApp (teacher_new_student, only while settings.teacher_whatsapp_new_student
// is ON and Meta approved it). Pure: TeacherAlert reads, this plans, the dedup keys make a repeat a
// no-op (rule 8). The WhatsApp row expires at the first lesson's start; a lesson retimed before it
// is sent drops it (send-stale.ts), so the old time never goes out.

export interface AlertTeacher extends StaffOnRecord {
  id: string;
  profile_id: string | null;
  phone_e164: string | null;
  tz: string;
  /** The CRM alert's {{1}} (teacherLessonCrm). */
  display_name_ar?: string | null;
}

export interface AlertLesson {
  id: string;
  starts_at: string;
  /** The CRM alert's duration. */
  ends_at?: string | null;
  /** The lesson's own link: a Meet one fills the v2 join button with its code. */
  meeting_link?: string | null;
  /** Set while a stand-in holds this one lesson: its regular teacher. */
  stand_in_for?: string | null;
  /** Held in our classroom (teacherNamed): v3, else teacher_new_student without v2's Meet code. */
  platform?: boolean;
  teacher: AlertTeacher | null;
}

/** teacher_lesson_v3's and _v4's parts of one lesson: its room, v4's Meet link, signed links. */
export interface AlertV3 {
  room: string;
  links: TeacherLessonTokens;
  /** The stored link v4's Meet button opens: a static lesson's only (meetLink). */
  stored: string | null;
}

interface AlertInput {
  lessons: readonly AlertLesson[];
  students: readonly { id: string; name: string; code?: string | null }[];
  kind: BookingKind;
  change?: PlaceChanged | undefined;
  now: Date;
  /** Per lesson, when teacher_lesson_v3 / _v4 is approved: the alert goes as the newest. */
  v3?: ReadonlyMap<string, AlertV3>;
  v4?: ReadonlyMap<string, AlertV3>;
}

/** One teacher's alert: the bell row (a profile to show it to), the WhatsApp row (a phone). */
interface TeacherAlertPlan {
  push: PushTarget | null;
  message: QueuedMessage | null;
}

/** Each distinct teacher with their first lesson of the booking. */
function firstLessons(lessons: readonly AlertLesson[]): { teacher: AlertTeacher; lesson: AlertLesson }[] {
  const byTeacher = new Map<string, { teacher: AlertTeacher; lesson: AlertLesson }>();
  for (const lesson of [...lessons].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))) {
    if (lesson.teacher && !byTeacher.has(lesson.teacher.id)) byTeacher.set(lesson.teacher.id, { teacher: lesson.teacher, lesson });
  }
  return [...byTeacher.values()];
}

function teacherNewStudentMessage(input: { names: readonly string[]; startsAt: Date; tz: string; kind: BookingKind }): OutboundTemplate {
  const kinds = ar.templates.teacherNewStudentKind;
  return {
    key: 'teacher_new_student',
    params: {
      '1': joinNames(input.names),
      '2': lessonWhenText(input.startsAt, input.tz),
      '3': input.kind === 'trial' ? kinds.trial : kinds.subscription,
    },
  };
}

interface AlertParts {
  teacher: AlertTeacher;
  lesson: AlertLesson;
  input: AlertInput;
  names: readonly string[];
}

/** teacher_lesson_v3 when it is approved and the lesson's values are complete. */
function v3Template({ teacher, lesson, input }: AlertParts): OutboundTemplate | null {
  const v3 = input.v3?.get(lesson.id);
  return v3 ? teacherLessonV3({ teacher, lesson, students: input.students, ...v3 }) : null;
}

/** teacher_lesson_v4 when approved, complete and the lesson has a usable stored link. */
function v4Template({ teacher, lesson, input }: AlertParts): OutboundTemplate | null {
  const v4 = input.v4?.get(lesson.id);
  const { students } = input;
  return v4 ? teacherLessonV4({ teacher, lesson, students, ...v4 }) : null;
}

/**
 * teacher_new_student, with the CRM's v2 values only off the platform: v2's join button is
 * meet.google.com/{{1}} (docs/19), which cannot open our classroom (no link beats no alert).
 */
function olderTemplate({ teacher, lesson, input, names }: AlertParts): OutboundTemplate {
  const startsAt = new Date(lesson.starts_at);
  const meta = teacherNewStudentMessage({ names, startsAt, tz: teacher.tz, kind: input.kind });
  const { students } = input;
  const crm = lesson.platform ? null : teacherLessonCrm({ teacher, lesson, students });
  return crm ? { ...meta, params: { ...meta.params, crm } } : meta;
}

/** Newest first: each one answers null unless approved and complete. */
const VERSIONS = [v4Template, v3Template] as const;

const alertTemplate = (parts: AlertParts): OutboundTemplate | null =>
  VERSIONS.map((build) => build(parts)).find((t) => t !== null) ?? olderTemplate(parts);

export function teacherAlerts(input: AlertInput): TeacherAlertPlan[] {
  const names = input.students.map((s) => s.name).filter((n) => n.trim() !== '');
  const studentId = input.students[0]?.id;
  return firstLessons(input.lessons).map(({ teacher, lesson }) => {
    const push = alertBell({ teacher, lesson, names, studentId, change: input.change });
    const template = alertTemplate({ teacher, lesson, input, names });
    // Only the lesson's teacher's number on record, and only while they are still on staff.
    const isNew = input.change?.action !== 'remove';
    const message =
      isNew && template && teacher.phone_e164 && staffReachable(teacher)
        ? queuedRow({
            phone: teacher.phone_e164,
            lessonId: lesson.id,
            template,
            dedupKey: `teacher_new_student:${lesson.id}:${teacher.id}${changeSuffix(input.change)}`,
            now: input.now,
            // About an upcoming lesson: never sent once it started (a send gate closed until then).
            expiresAt: new Date(lesson.starts_at),
          })
        : null;
    return { push, message };
  });
}
