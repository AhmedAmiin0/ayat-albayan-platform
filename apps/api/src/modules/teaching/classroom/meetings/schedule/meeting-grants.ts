import { permissionSchema, systemPermissionsOf, type Permission } from '@ab/catalog';
import { meetingInviteeKindSchema, type MeetingInviteeInput, type MeetingInviteeKind } from '@ab/schedule';
import { ForbiddenException } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';

// docs/72 Part 7 item 8: a teacher's meetings follow three grantable keys; meetings.write stays
// the scheduled meeting for every role. POST /meetings lets in meetings.write or meetings.instant,
// so this gate decides by kind. Other roles keep what they had: the system assistant role holds
// meetings.write but none of the teacher keys, and gating it would take away its meetings.

/** The key that lets a teacher invite this kind; a typed phone is the resolver's (admin, sales). */
const INVITE_KEY = z
  .record(meetingInviteeKindSchema, permissionSchema.nullable())
  .readonly()
  .decode({
    staff: 'meetings.invite_staff',
    student: 'meetings.invite_students',
    phone: null,
  });
const INSTANT: Permission = 'meetings.instant';
const SCHEDULED: Permission = 'meetings.write';

const keyBound = (user: Pick<AuthUser, 'role'>): boolean => user.role === 'teacher';

/** The AuthGuard always sets permissions; an internal call falls back to its system role's. */
const holds = (user: Pick<AuthUser, 'role' | 'permissions'>, key: Permission): boolean =>
  (user.permissions ?? (user.role ? systemPermissionsOf(user.role) : [])).includes(key);

const missing = (key: Permission): ForbiddenException =>
  new ForbiddenException({ code: 'missing_permission', message: 'missing_permission', permission: key });

/** May this login invite someone of this kind (the invitee options list only those)? */
export function mayInviteKind(user: AuthUser, kind: MeetingInviteeKind): boolean {
  const key = INVITE_KEY[kind];
  return !keyBound(user) || key === null || holds(user, key);
}

/** 403 missing_permission (with the key) when one of these kinds needs a key the teacher lacks. */
export function assertMayInvite(user: AuthUser, kinds: readonly MeetingInviteeKind[]): void {
  const kind = kinds.find((k) => !mayInviteKind(user, k));
  const key = kind && INVITE_KEY[kind];
  if (key) throw missing(key);
}

/** The key a meeting's kind needs, or null when the route's own key is enough. */
const instantKey = (user: AuthUser): Permission | null => (keyBound(user) ? INSTANT : null);
const kindKey = (user: AuthUser, instant: boolean): Permission | null =>
  instant ? instantKey(user) : SCHEDULED;

/**
 * POST /meetings: a scheduled meeting needs meetings.write, an instant one (no startsAt) a
 * teacher's meetings.instant; then its invitees.
 */
export function assertMayCreateMeeting(
  user: AuthUser,
  body: { startsAt?: string | undefined; invitees?: readonly MeetingInviteeInput[] | undefined },
): void {
  const key = kindKey(user, body.startsAt === undefined);
  if (key !== null && !holds(user, key)) throw missing(key);
  assertMayInvite(user, (body.invitees ?? []).map((i) => i.kind));
}
