import {
  lessonReminder24hMessage,
  lessonReminderMessage,
  localDayStart,
  reminderDue,
} from '@ab/shared';
import type { LessonStatus } from '@ab/catalog';
import { countsOnPackage } from '@ab/schedule';
import { queuedRow, type QueuedMessage } from '@/modules/messaging/reminders/queued-row';
import type { StaffOnRecord } from './staff-reachable';
import { teacherReminderDue } from './teacher-due';
import type { TeacherLinks } from './teacher-lesson.crm';
import { teacherTemplate } from './teacher-template';

// R-MSG-02 reminder planning (docs/12 §7). Pure: the job calls it every tick; the dedup keys
// (docs/12 §2.2, one per lesson + recipient + type) make a repeated tick a no-op (rule 8).

export interface ReminderGuardian {
  id: string;
  phone_e164: string;
  tz: string;
}

export interface ReminderLesson {
  id: string;
  starts_at: string;
  /** The classroom link's expiry (room close) is counted from it. */
  ends_at: string;
  status: LessonStatus;
  meeting_link: string | null;
  /** meeting_mode: teachers.meeting_mode (migration 490), null = the academy default; optional in fakes. */
  teacher:
    | ({ id: string; display_name_ar: string; phone_e164: string | null; tz: string; meeting_mode?: string | null } & StaffOnRecord)
    | null;
  students: { id: string; name: string; code?: string | null; guardian: ReminderGuardian | null }[];
  /** Its package (a trial follows trial_lessons_platform) and what it counts on (no rule = the
   * package); each optional in fakes. */
  rule?: { package?: string | null; counted_on?: string } | null;
}

export interface ReminderPlanInput {
  lessons: readonly ReminderLesson[];
  /** The lesson_reminder rule's minutes_before (legacy: settings.reminder_minutes_before). */
  minutesBefore: number;
  /** lesson_reminder on (default); false = no same-day guardian reminder. */
  sameDay?: boolean;
  /** lesson_reminder_24h on AND approved in the registry; dayBeforeAt = its send_at_local (null = the lesson's time). */
  dayBefore: boolean;
  dayBeforeAt?: string | null;
  /** teacher_lesson_reminder on (R-NOT-03; default on) and its lead time (default minutesBefore). */
  teacherReminders?: boolean;
  teacherMinutesBefore?: number;
  /** The web origin (firstWebOrigin): the teacher's CRM reminder links are absolute. */
  origin: string;
  /** Per lesson: the teacher's signed join and report links (the job makes them). */
  teacherLinks?: ReadonlyMap<string, TeacherLinks>;
  /** teacher_lesson_v3 / _v4 approved: the teacher's reminder goes as the newest that fits. */
  teacherVersions?: { v3: boolean; v4: boolean };
  /** Lesson id → when its teacher's new-student alert was queued (teacher-due.ts). */
  teacherAlerted?: ReadonlyMap<string, string>;
  now: Date;
}

/** Only these get reminders; a cancelled / rescheduled / past lesson never does. */
export const REMINDER_LESSON_STATUSES = ['scheduled', 'confirmed'] as const satisfies readonly LessonStatus[];

export const isOpen = (status: LessonStatus): boolean => (REMINDER_LESSON_STATUSES as readonly string[]).includes(status);

/** Each guardian of the lesson's students with their own children in it. */
function byGuardian(lesson: ReminderLesson): { guardian: ReminderGuardian; names: string[] }[] {
  const groups = new Map<string, { guardian: ReminderGuardian; names: string[] }>();
  for (const s of lesson.students) {
    if (!s.guardian) continue;
    const group = groups.get(s.guardian.id) ?? { guardian: s.guardian, names: [] };
    group.names.push(s.name);
    groups.set(s.guardian.id, group);
  }
  return [...groups.values()];
}

/** That text has a confirm and a reschedule button: one family never answers for a group. */
const asksDayBefore = (lesson: ReminderLesson, { dayBefore }: ReminderPlanInput): boolean =>
  dayBefore && countsOnPackage(lesson.rule);

function guardianRows(lesson: ReminderLesson, input: ReminderPlanInput): QueuedMessage[] {
  const startsAt = new Date(lesson.starts_at);
  const dayBefore = asksDayBefore(lesson, input);
  const { minutesBefore, now } = input;
  const rows: QueuedMessage[] = [];
  for (const { guardian, names } of byGuardian(lesson)) {
    const message = { names, startsAt, tz: guardian.tz, meetingLink: lesson.meeting_link };
    const to = { phone: guardian.phone_e164, guardianId: guardian.id, lessonId: lesson.id, now, expiresAt: startsAt };
    if (input.sameDay !== false && reminderDue({ kind: 'same_day', startsAt, tz: guardian.tz, minutesBefore, now })) {
      const template = lessonReminderMessage(message);
      rows.push(queuedRow({ ...to, template, dedupKey: `lesson_reminder:${lesson.id}:${guardian.id}` }));
    }
    if (dayBefore && reminderDue({ kind: 'day_before', startsAt, tz: guardian.tz, minutesBefore, sendAtLocal: input.dayBeforeAt, now })) {
      const template = lessonReminder24hMessage({ ...message, lessonId: lesson.id });
      const dedupKey = `lesson_reminder_24h:${lesson.id}:${guardian.id}`;
      // "Tomorrow" is only true until the lesson's day starts for the guardian; never sent later.
      rows.push(queuedRow({ ...to, template, dedupKey, expiresAt: localDayStart(startsAt, guardian.tz) }));
    }
  }
  return rows;
}

function teacherRow(lesson: ReminderLesson, input: ReminderPlanInput): QueuedMessage[] {
  const { teacher } = lesson;
  if (!teacher?.phone_e164 || !teacherReminderDue(lesson, input)) return [];
  const startsAt = new Date(lesson.starts_at);
  const links = input.teacherLinks?.get(lesson.id);
  const v = input.teacherVersions ?? { v3: false, v4: false };
  const template = teacherTemplate({ teacher, lesson, origin: input.origin, links, ...v });
  const dedupKey = `teacher_lesson_reminder:${lesson.id}:${teacher.id}`;
  const to = { phone: teacher.phone_e164, lessonId: lesson.id, now: input.now, expiresAt: startsAt };
  return [queuedRow({ ...to, template, dedupKey })];
}

/**
 * Every reminder due at `now`: same-day to each guardian (wording and time in the guardian's tz)
 * and to the teacher (teacher's tz, own lead time; unless teacher_lesson_reminder is OFF), plus
 * the day-before one when enabled. Same-day ones expire at the lesson start, the day-before one
 * at the guardian's midnight before it: a row the sender could not send in time never goes late.
 */
export function planReminders(input: ReminderPlanInput): QueuedMessage[] {
  return input.lessons
    .filter((l) => isOpen(l.status) && Date.parse(l.starts_at) > input.now.getTime())
    .flatMap((l) => [...guardianRows(l, input), ...(input.teacherReminders === false ? [] : teacherRow(l, input))]);
}
