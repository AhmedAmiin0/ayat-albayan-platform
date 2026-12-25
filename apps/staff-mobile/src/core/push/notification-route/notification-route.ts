import type { PushKind } from '@ab/catalog';
import { canOpen, tabOpen, type TabRoute } from '@/core/auth/route-permissions';
import type { Can } from '@ab/mobile-kit';
import { threadHref } from '@/inbox/thread/hooks/thread-cache';
import { assistantRouteFor, salesRouteFor } from '@/core/push/notification-route.roles';
import {
  pushKind,
  pushLessonRoom,
  pushPhone,
  pushStudentId,
} from '@/core/push/push-data';
import type { PushTree } from './push-tree.types';
import { teacherRouteFor } from './teacher-route';

// Where a tapped push (or a bell row) opens (R-MOB-01, R-NOT-01); the data is checked in push-data.

export { pushKind, pushPhone } from '@/core/push/push-data';
export { teacherRouteFor } from './teacher-route';

const toThread = (data: unknown) => {
  const phone = pushPhone(data);
  return phone ? threadHref(phone) : '/inbox';
};

const toStudent = (data: unknown) => {
  const student = pushStudentId(data);
  return student ? `/students/${student}` : '/students';
};

/** The internal meetings list (the room itself opens from there, in the browser). */
const ADMIN_MEETINGS = '/more/live/meetings';

/** Academy settings hold the Google sync status card (docs/24 §3). */
const ADMIN_SETTINGS = '/more/ops/settings';

const ADMIN_AUTOMATIONS = '/more/automations';

/**
 * A lead, message or failed reminder → its thread; a confirmation or an update push (its cover
 * sits over every screen) → Today; a report, payment or new student → the student; a meeting →
 * the list; Google sync → settings. Without its id, the list. Typed by PushKind: exhaustive.
 */
const ROUTES: Record<PushKind, (data: unknown) => string> = {
  new_lead: toThread,
  new_message: toThread,
  reminder_failed: toThread,
  lesson_needs_confirmation: () => '/',
  report_submitted: toStudent,
  payment_due: toStudent,
  new_student: toStudent,
  meeting_invite: () => ADMIN_MEETINGS,
  google_sync_alert: () => ADMIN_SETTINGS,
  // docs/31 §2: the chat's teacher, family and assistant; never sent to an admin.
  channel_message: () => '/',
  // Salespeople only; never sent to an admin.
  commission_earned: () => '/',
  // A schedule change: the student.
  lesson_rescheduled: toStudent,
  lesson_cancelled: toStudent,
  course_paused: toStudent,
  course_resumed: toStudent,
  payment_received: toStudent,
  lesson_attend_ask: () => '/',
  lesson_attend_ring: () => '/',
  lesson_call: (data) => pushLessonRoom(data) ?? '/',
  lesson_call_missed: (data) => pushLessonRoom(data) ?? '/',
  inbox_mention: toThread,
  automation_stopped: () => ADMIN_AUTOMATIONS,
  app_update_required: () => '/',
};

const tabOf = (href: string): TabRoute => (href.startsWith('/inbox') ? 'inbox' : href.startsWith('/students') ? 'students' : 'today');

/** More is always there; its rows need their own permission. */
function adminOpens(href: string, can: Can): boolean {
  if (href === ADMIN_MEETINGS) return can('meetings.read');
  if (href === ADMIN_SETTINGS) return canOpen(can, 'settings');
  if (href === ADMIN_AUTOMATIONS) return can('automation.manage');
  return tabOpen(can, tabOf(href));
}

/** null for anything not our push; a screen the role cannot see opens More instead. */
export function routeFor(data: unknown, can: Can = () => true): string | null {
  const kind = pushKind(data);
  if (!kind) return null;
  const href = ROUTES[kind](data);
  return adminOpens(href, can) ? href : '/more';
}

const TREE_ROUTES: Record<PushTree, (data: unknown, can: Can) => string | null> = {
  admin: routeFor,
  teacher: teacherRouteFor,
  sales: salesRouteFor,
  assistant: assistantRouteFor,
};

/** The route map of the tree the app is in (no tree falls back to another's). */
export function routeIn(tree: PushTree, data: unknown, can: Can = () => true): string | null {
  return TREE_ROUTES[tree](data, can);
}

export { notificationsHref } from './notifications-href';
