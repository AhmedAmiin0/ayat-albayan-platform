import { HOME_BY_ROLE, type AnyPushKind, type FamilyPushKind, type UserRole } from '@ab/catalog';
import { z } from 'zod';

type Data = Readonly<Record<string, unknown>> | null | undefined;

const ringData = z.object({ lessonId: z.uuid() });

const lessonIdOf = (data: Data): string | null => ringData.safeParse(data).data?.lessonId ?? null;

/** A ring (docs/79 §3) opens the lesson's room; a family's opens its join page (no studentId). */
const RING_PATHS = {
  staff: (id: string) => `/classroom/${id}`,
  family: (id: string) => `/lesson/${id}`,
} as const;

const RING_KINDS: ReadonlySet<AnyPushKind> = new Set(['lesson_call', 'lesson_call_missed']);

/** The staff room of the rung lesson, else the role's home. */
export function lessonRingStaffPath(role: UserRole, data: Data): string {
  const id = lessonIdOf(data);
  return id ? RING_PATHS.staff(id) : HOME_BY_ROLE[role];
}

/** A family login's bell row: a ring opens the lesson's join page; anything else the portal. */
export function familyNotificationPath(
  kind: AnyPushKind | null,
  data: Data,
  role: UserRole,
): string {
  const id = kind && RING_KINDS.has(kind) ? lessonIdOf(data) : null;
  return id ? RING_PATHS.family(id) : HOME_BY_ROLE[role];
}

const home = (role: UserRole): string => HOME_BY_ROLE[role];

/**
 * Kinds whose bell row opens the reader's home: the family app's own (docs/50 §5.6) reach only
 * portal logins, so a staff area never gets them; an app update notice has no page of its own.
 */
export const HOME_ROUTES: Readonly<
  Record<FamilyPushKind | 'app_update_required', (role: UserRole) => string>
> = {
  lesson_starting: home,
  lesson_live: home,
  report_sent: home,
  lesson_request_declined: home,
  family_app_update: home,
  meeting_live: home,
  app_update_required: home,
};
