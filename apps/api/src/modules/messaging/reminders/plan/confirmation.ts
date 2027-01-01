import { countsOnPackage } from '@ab/schedule';
import { joinNames, lessonWhenText } from '@ab/shared';
import { MINUTE_MS, RIYADH_TZ } from '@ab/time';
import type { PushEvent } from '@/common/push/push.service';
import type { ReminderLesson } from './reminders.plan';

/** Nobody confirms a lesson of a group course: one family cannot answer for the others. */
const unanswered = (l: ReminderLesson): boolean =>
  l.status === 'scheduled' && countsOnPackage(l.rule);

/**
 * R-MOB-01 lesson_needs_confirmation (docs/12 §6): at the same-day reminder time
 * (lesson_reminder minutes_before) the lesson is still `scheduled` — nobody confirmed it.
 * PushService's dedup key (lesson id) makes it once per lesson.
 */
export function needsConfirmation(
  lessons: readonly ReminderLesson[],
  at: { now: Date; minutesBefore: number },
): ReminderLesson[] {
  const until = (l: ReminderLesson): number => Date.parse(l.starts_at) - at.now.getTime();
  return lessons
    .filter(unanswered)
    .filter((l) => until(l) > 0 && until(l) <= at.minutesBefore * MINUTE_MS);
}

/** The push for one such lesson: one text for every admin, so in the academy's time (Riyadh). */
export function confirmationPush(lesson: ReminderLesson): PushEvent {
  return {
    subject: lesson.id,
    vars: {
      names: joinNames(lesson.students.map((s) => s.name)),
      when: lessonWhenText(new Date(lesson.starts_at), RIYADH_TZ),
    },
    data: { lessonId: lesson.id },
  };
}
