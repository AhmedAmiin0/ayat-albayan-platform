import type { TemplateKey } from '@ab/shared';

/** The family's own link to our classroom; it also names the lesson and its time. */
export const FAMILY_LINK_KEY = 'lesson_join_link' satisfies TemplateKey;

/**
 * The templates that tell a family about one upcoming lesson. On a lesson of our classroom the
 * link replaces the same-day reminder (withoutPlain), so a reader of «was the family told?» that
 * leaves it out misses every such lesson.
 */
export const FAMILY_LESSON_KEYS = [
  'lesson_reminder',
  'lesson_reminder_meet',
  'lesson_reminder_plain',
  'lesson_reminder_24h',
  FAMILY_LINK_KEY,
] as const satisfies readonly TemplateKey[];
