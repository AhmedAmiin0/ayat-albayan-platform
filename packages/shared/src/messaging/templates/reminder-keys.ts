import type { TemplateKey } from './templates';

/** Reminder templates: rows of a cancelled lesson with these keys are dropped, join links too. */
export const REMINDER_KEYS = [
  'lesson_reminder',
  'lesson_reminder_meet',
  'lesson_reminder_plain',
  'lesson_reminder_24h',
  'teacher_lesson_reminder',
  'teacher_lesson_reminder_meet',
  'lesson_join_link',
] as const satisfies readonly TemplateKey[];
