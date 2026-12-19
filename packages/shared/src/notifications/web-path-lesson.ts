import { HOME_BY_ROLE, type AnyPushKind, type UserRole } from '@ab/catalog';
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
