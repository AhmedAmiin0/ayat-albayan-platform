import { TEACHER_LESSON_KEYS, type TemplateKey } from '@ab/shared';
import { FAMILY_LESSON_KEYS } from '@/common/rules/family-lesson-keys';
import { RENEWAL_KEYS } from './renewal-keys';

/** Job-queued keys; every other key is sent because someone acted (checked by a test). */
export const AUTOMATIC_KEYS: readonly TemplateKey[] = [
  ...FAMILY_LESSON_KEYS,
  'teacher_lesson_reminder',
  'teacher_lesson_reminder_meet',
  'follow_up_slots',
  'renewal_due',
  'lesson_rating',
  'academy_package_renewal_link_v1',
  'package_finished',
];
const AUTOMATIC: ReadonlySet<string> = new Set(AUTOMATIC_KEYS);

/** The hold of an automatic row while the switch is OFF (failed, no push). */
export const AUTO_OFF = {
  code: 'auto_off',
  text: 'automatic messages are off in settings',
} as const;

interface AutoRow {
  template_key: string | null;
  created_by: string | null;
  dedup_key?: string | null;
}

const keyStarts = (row: AutoRow, prefix: string): boolean =>
  (row.dedup_key ?? '').startsWith(prefix);

/**
 * teacher_lesson_v3 / _v4 carry the same-day reminder (automatic) and the new-student alert (a
 * booking): the reminder's dedup key names it, so only that one is held while the switch is OFF.
 */
const remindsTeacher = (row: AutoRow): boolean =>
  TEACHER_LESSON_KEYS.some((k) => k === row.template_key) &&
  keyStarts(row, 'teacher_lesson_reminder:');

/**
 * A job-made row of an automatic kind, held (failed 'auto_off') while auto_messages_enabled is OFF.
 * created_by tells them apart: the jobs leave it null; an admin's inbox send of the same template
 * carries the admin (ThreadSendService) and goes. Booking confirmations and report_ready are never
 * automatic here. The renewal's answer to a family is a plain text, so its key tells.
 */
export function isAutomatic(row: AutoRow): boolean {
  return (
    row.created_by === null &&
    (AUTOMATIC.has(row.template_key ?? '') ||
      remindsTeacher(row) ||
      keyStarts(row, RENEWAL_KEYS.reply))
  );
}
