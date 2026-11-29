import {
  DEFAULT_MEETING_DURATION,
  MEETING_MAX_AHEAD_DAYS,
  plannedEnd,
  scheduleProblem,
} from '@ab/schedule';
import { BadRequestException } from '@nestjs/common';
import type { InvitePolicy } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.policy';
import type { StoredInvitee } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';

// R-MEET-01: a scheduled meeting starts in the future, at most 90 days ahead, and lasts 15..240
// minutes (the schema checks the range). No startsAt = an instant meeting, exactly as before.

interface ScheduleTimes {
  startsAt: string | null;
  plannedEndAt: string | null;
}

const MIN_MS = 60_000;

/** 400 starts_in_past | too_far_ahead. A duration without a start is ignored (instant). */
export function scheduleTimes(
  v: { startsAt?: string | undefined; durationMin?: number | undefined },
  now: Date,
): ScheduleTimes {
  if (!v.startsAt) return { startsAt: null, plannedEndAt: null };
  const problem = scheduleProblem(v.startsAt, now, MEETING_MAX_AHEAD_DAYS);
  if (problem) throw new BadRequestException({ code: problem, message: problem });
  const startsAt = new Date(v.startsAt).toISOString();
  return {
    startsAt,
    plannedEndAt: plannedEnd(startsAt, v.durationMin ?? DEFAULT_MEETING_DURATION),
  };
}

/** The planned-time columns a reschedule writes: both of them, or none. */
export const timesPatch = (t: ScheduleTimes | null) =>
  t?.startsAt && t.plannedEndAt ? { starts_at: t.startsAt, planned_end_at: t.plannedEndAt } : {};

const changesTimes = (patch: { startsAt?: string | undefined; durationMin?: number | undefined }) =>
  patch.startsAt !== undefined || patch.durationMin !== undefined;

/** The scheduled meeting's length in minutes, null when it has no planned times. */
const lengthOf = (m: { starts_at: string | null; planned_end_at: string | null }) =>
  m.starts_at && m.planned_end_at
    ? (Date.parse(m.planned_end_at) - Date.parse(m.starts_at)) / MIN_MS
    : null;

/**
 * PATCH /meetings/:id: the new times from what is sent and what the meeting has. A new start keeps
 * the current length unless a duration is sent; a duration alone needs a scheduled meeting (400
 * not_scheduled). null = the times do not change.
 */
export function rescheduleTimes(
  current: { starts_at: string | null; planned_end_at: string | null },
  patch: { startsAt?: string | undefined; durationMin?: number | undefined },
  now: Date,
): ScheduleTimes | null {
  if (!changesTimes(patch)) return null;
  const length = lengthOf(current);
  const startsAt = patch.startsAt ?? current.starts_at;
  if (!startsAt) throw new BadRequestException({ code: 'not_scheduled', message: 'not_scheduled' });
  return scheduleTimes({ startsAt, durationMin: patch.durationMin ?? length ?? undefined }, now);
}

/**
 * A family the cancellation may reach: its invitation found the window closed (it may be open
 * now), or one of its texts went out, whatever a later resend did (failed, invite_limit). Never a
 * family that never got the invitation (markStale only marks never-delivered phones, so a stale
 * row never matches).
 */
export const mayTell = (i: StoredInvitee, delivered: ReadonlySet<string>): boolean =>
  i.status === 'window_closed' || delivered.has(i.phone_e164 ?? '');

/** A family the cancellation chat text goes to: mayTell, with a phone the caller may write to. */
export function familyMayHear(
  i: StoredInvitee,
  delivered: ReadonlySet<string>,
  policy: Pick<InvitePolicy, 'mayChat'>,
): boolean {
  const phone = i.phone_e164 ?? '';
  return mayTell(i, delivered) && phone !== '' && policy.mayChat(phone);
}
