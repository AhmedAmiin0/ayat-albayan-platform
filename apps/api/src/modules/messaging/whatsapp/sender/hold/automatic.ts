import { TEACHER_LESSON_KEYS } from '@ab/shared';
import { z } from 'zod';
import { AUTOMATIC_KEYS } from '@/modules/messaging/whatsapp/sender/send-stale';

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
  origin_kind?: string | null;
}

/** Job origins that act on their own (an automation, an answer); a broadcast is sent by staff. */
const heldOriginSchema = z.enum(['automation', 'answer']);
const heldOrigin = (row: AutoRow): boolean => heldOriginSchema.safeParse(row.origin_kind).success;

/**
 * teacher_lesson_v3 / _v4 carry the same-day reminder (automatic) and the new-student alert (a
 * booking): the reminder's dedup key names it, so only that one is held while the switch is OFF.
 */
const remindsTeacher = (row: AutoRow): boolean =>
  TEACHER_LESSON_KEYS.some((k) => k === row.template_key) &&
  (row.dedup_key ?? '').startsWith('teacher_lesson_reminder:');

/**
 * A job-made row of an automatic kind, held (failed 'auto_off') while
 * settings.auto_messages_enabled is OFF. created_by tells them apart: the jobs leave it null; an
 * admin's inbox send of the same template carries the admin (ThreadSendService) and goes. Booking confirmations and report_ready
 * are never automatic here; rows an automation or an answer wrote always are.
 */
export function isAutomatic(row: AutoRow): boolean {
  const automatic = AUTOMATIC.has(row.template_key ?? '') || remindsTeacher(row) || heldOrigin(row);
  return row.created_by === null && automatic;
}
