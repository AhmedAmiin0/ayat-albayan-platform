import { isOpen } from './plan/reminders.plan';
import type { ReminderLesson } from './plan/reminders.plan.types';
import { teacherReminderDue, type TeacherTiming } from './plan/teacher-due';
import type { RemindersRepo } from './reminders.repo';

/**
 * The alerts of the lessons whose teacher reminder is due this tick, not the whole lookahead;
 * none read while teacher_lesson_reminder is off.
 */
export function dueTeacherAlerts(
  repo: Pick<RemindersRepo, 'teacherAlerts'>,
  lessons: readonly ReminderLesson[],
  at: TeacherTiming & { teacherReminders: boolean },
): Promise<Map<string, string>> {
  const due = at.teacherReminders
    ? lessons.filter((l) => isOpen(l.status) && teacherReminderDue(l, at))
    : [];
  return due.length > 0 ? repo.teacherAlerts(due) : Promise.resolve(new Map<string, string>());
}
