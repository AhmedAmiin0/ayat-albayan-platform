import {
  FOLLOW_UP_STATUSES,
  followUpCycle,
  followUpKeyCycle,
  isLessonTimed,
  messageExpired,
  type TemplateKey,
} from '@ab/shared';
import type { LeadStatus, LessonStatus } from '@ab/catalog';
import { REMINDER_KEYS } from '@/modules/messaging/reminders/reminders.repo';
import { isStaffAlert, staffStale, type StaffAtSend } from '@/modules/messaging/reminders/plan/staff-reachable';

// Send-time check of a queued row (docs/12 §3.3): rows wait in the queue while the send gate is
// closed (until cut-over, after a kill-switch OFF), so what was right to queue may be wrong to send.

/** The lead columns the check reads (sender.queries DUE_COLUMNS). */
export interface StaleLead {
  status: LeadStatus;
  follow_up_paused: boolean;
  last_inbound_at: string | null;
  created_at: string;
}

export interface StaleInput {
  template_key: string | null;
  dedup_key: string | null;
  lesson_id: string | null;
  lead_id: string | null;
  lesson: { status: LessonStatus } | null;
  lead: StaleLead | null;
  /** The person has an open marketing stop (message_opt_outs), read by the worker at send time. */
  marketing_stopped?: boolean;
}

const OPEN_LESSON: readonly LessonStatus[] = ['scheduled', 'confirmed'];
const FOLLOW_UP: readonly string[] = FOLLOW_UP_STATUSES;

/**
 * Why this row must not go out any more, or null:
 * - a booking confirmation / reminder / classroom link whose lesson was cancelled or moved
 *   (rescheduling makes a new lesson with its own confirmation);
 * - a follow-up to a lead who paused (or asked to stop), moved out of the follow-up statuses,
 *   or wrote again since it was queued (a new silence gets its own follow-up).
 * report_ready, renewal_due and admin texts are not lesson-timed and pass (renewal_due rows are
 * failed when the renewal task closes, AlertsQueries.closeTasks).
 */
export function staleReason(row: StaleInput): string | null {
  if (isLessonTimed(row.template_key) && row.lesson && !OPEN_LESSON.includes(row.lesson.status)) {
    return `lesson ${row.lesson.status}`;
  }
  return row.template_key === 'follow_up_slots' && row.lead_id ? followUpStale(row) : null;
}

/** The new-student alert, also when it goes as teacher_lesson_v3 / _v4 (its dedup key names it). */
const isNewStudentAlert = (row: { template_key: string | null; dedup_key: string | null }) =>
  row.template_key === 'teacher_new_student' ||
  (row.dedup_key ?? '').startsWith('teacher_new_student:');

/** Dropped when the lesson moved or is no longer open, since it would announce the old time. */
function newStudentRetimed(row: {
  template_key: string | null;
  dedup_key: string | null;
  expires_at: string | null;
  lesson: { starts_at: string; status: LessonStatus } | null;
}): boolean {
  if (!isNewStudentAlert(row) || !row.lesson) return false;
  if (!OPEN_LESSON.includes(row.lesson.status)) return true;
  return !!row.expires_at && Date.parse(row.expires_at) !== Date.parse(row.lesson.starts_at);
}

/** What dropReason reads: a staff alert also carries its teacher as found at send time (staffAtSend). */
export type DropInput = StaleInput & {
  expires_at: string | null;
  lesson: { starts_at: string; status: LessonStatus } | null;
  phone_e164?: string;
  staff?: readonly StaffAtSend[];
};

interface Drop {
  code: 'expired' | 'stale';
  text: string;
}

const staffGone = (row: DropInput): string | null =>
  row.staff && isStaffAlert(row.template_key) ? staffStale(row.staff, row.phone_e164 ?? '') : null;

/** A follow-up to a person with an open marketing stop (asked at send time, docs/77 §8). */
const marketingStopped = (row: DropInput): string | null =>
  row.template_key === 'follow_up_slots' && row.marketing_stopped === true ? 'marketing stopped' : null;

const STALE_CHECKS: readonly ((row: DropInput) => string | null)[] = [
  staffGone,
  (row) => (newStudentRetimed(row) ? 'lesson retimed' : null),
  marketingStopped,
  staleReason,
];

/**
 * Why a queued row is no longer right to send (its time aside): a staff alert whose teacher may no
 * longer hear from the academy (staffStale), a retimed new-student alert, or stale (above).
 * A staff retry asks it too, so a retried row is refused instead of dropped at send time.
 */
export function staleDrop(row: DropInput): Drop | null {
  const text = STALE_CHECKS.reduce<string | null>((found, check) => found ?? check(row), null);
  return text === null ? null : { code: 'stale', text };
}

/** A queued row the worker drops before claiming it: past its send window, or staleDrop. */
export function dropReason(row: DropInput, now: Date): Drop | null {
  const expired = messageExpired({
    templateKey: row.template_key,
    expiresAt: row.expires_at,
    lessonStartsAt: row.lesson?.starts_at ?? null,
    now,
  });
  return expired ? { code: 'expired', text: 'expired before it was sent' } : staleDrop(row);
}

function followUpStale({ lead, dedup_key }: StaleInput): string | null {
  if (!lead) return 'lead deleted';
  if (lead.follow_up_paused) return 'follow-ups paused';
  if (!FOLLOW_UP.includes(lead.status)) return `lead ${lead.status}`;
  const cycle = followUpKeyCycle(dedup_key);
  return cycle !== null && cycle !== followUpCycle(lead) ? 'lead wrote again' : null;
}

/** Job-queued keys; every other key is sent because someone acted (checked by a test). */
export const AUTOMATIC_KEYS: readonly TemplateKey[] = [...REMINDER_KEYS, 'follow_up_slots', 'renewal_due', 'lesson_rating'];
