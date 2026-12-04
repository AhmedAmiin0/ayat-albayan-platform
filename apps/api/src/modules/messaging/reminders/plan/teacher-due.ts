import { localDayStart, reminderDue } from '@ab/shared';
import type { ReminderLesson } from './reminders.plan.types';
import { staffReachable } from './staff-reachable';

/** What decides when the teacher's same-day reminder is due. */
export interface TeacherTiming {
  /** The lesson_reminder rule's minutes_before (the teacher's default lead time). */
  minutesBefore: number;
  teacherMinutesBefore?: number;
  /** Lesson id → when its teacher's new-student alert was queued (not failed). */
  teacherAlerted?: ReadonlyMap<string, string>;
  now: Date;
}

/**
 * The new-student alert is the same lesson message (teacher_lesson_v3): one that reached the
 * teacher on the lesson's own day (teacher's tz) already did the same-day reminder's job.
 */
function alertedOnLessonDay(lesson: ReminderLesson, tz: string, at: TeacherTiming): boolean {
  const alerted = at.teacherAlerted?.get(lesson.id);
  const dayStart = localDayStart(new Date(lesson.starts_at), tz).getTime();
  return alerted !== undefined && Date.parse(alerted) >= dayStart;
}

/**
 * The teacher's same-day reminder is due now (teacher's tz, own lead time) and they can get it:
 * a phone and reachable on WhatsApp. Shared by the plan and the job (which makes the links first).
 */
export function teacherReminderDue(lesson: ReminderLesson, at: TeacherTiming): boolean {
  const { teacher } = lesson;
  if (!teacher?.phone_e164 || !staffReachable(teacher)) return false;
  const minutesBefore = at.teacherMinutesBefore ?? at.minutesBefore;
  const due = reminderDue({
    kind: 'same_day',
    startsAt: new Date(lesson.starts_at),
    tz: teacher.tz,
    minutesBefore,
    now: at.now,
  });
  return due && !alertedOnLessonDay(lesson, teacher.tz, at);
}
