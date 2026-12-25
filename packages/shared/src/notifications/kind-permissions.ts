import type { AnyPushKind, Permission } from '@ab/catalog';

/** What every bell row needs: the staff member reads their own notifications (R-NOT-01). */
const BELL: readonly Permission[] = ['notifications.push'];
/** An inbox event names a family and quotes their message: only for who may read the inbox. */
const INBOX: readonly Permission[] = ['notifications.push', 'inbox.read'];
/** The Google sync's own alerts (docs/24): for who may read the settings, i.e. admins. */
const SETTINGS: readonly Permission[] = ['notifications.push', 'settings.read'];
/** Wallet news, for whoever may read their own earnings. */
const EARNINGS: readonly Permission[] = ['notifications.push', 'self.sales_earnings'];
/** The family app's own kinds (docs/50 §5.6): a guardian or student login, never staff. */
const FAMILY: readonly Permission[] = ['notifications.push', 'self.portal'];

/**
 * The permissions a profile must hold, at send time, to get a notification of each kind (bell row,
 * browser and app alike). PushService checks them against the profile's effective permissions.
 */
export const PUSH_KIND_PERMISSIONS: Readonly<Record<AnyPushKind, readonly Permission[]>> = {
  new_lead: INBOX,
  new_message: INBOX,
  reminder_failed: INBOX,
  lesson_needs_confirmation: BELL,
  report_submitted: BELL,
  payment_due: BELL,
  new_student: BELL,
  meeting_invite: BELL,
  google_sync_alert: SETTINGS,
  channel_message: BELL,
  commission_earned: EARNINGS,
  // A schedule change: the teacher, and the family once they hold the bell.
  lesson_rescheduled: BELL,
  lesson_cancelled: BELL,
  course_paused: BELL,
  course_resumed: BELL,
  // A payment came in (the admins and the student's assistant).
  payment_received: BELL,
  // docs/76: the lesson's teacher and its family logins alike (both hold the bell).
  lesson_attend_ask: BELL,
  lesson_attend_ring: BELL,
  // docs/79: a ring to join and its missed notice, to the teacher or the family alike.
  lesson_call: BELL,
  lesson_call_missed: BELL,
  // An @mention in a chat's internal note: only for who may read that inbox.
  inbox_mention: INBOX,
  // An automation stopped itself: only for who may manage automations.
  automation_stopped: ['notifications.push', 'automation.manage'],
  // A raised lowest build: every staff phone holding the app, teachers included.
  app_update_required: BELL,
  // docs/50 §5.6: a lesson's join window opened; its report was sent to the family.
  lesson_starting: FAMILY,
  lesson_live: FAMILY,
  report_sent: FAMILY,
  lesson_request_declined: FAMILY,
  family_app_update: FAMILY,
};

/** May a profile holding `held` be told about `kind`? */
export function mayReceivePush(kind: AnyPushKind, held: readonly string[]): boolean {
  return PUSH_KIND_PERMISSIONS[kind].every((p) => held.includes(p));
}
