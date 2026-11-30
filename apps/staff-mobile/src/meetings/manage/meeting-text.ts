import { apiErrorCode } from '@ab/client-core';
import type { MeetingView } from '@ab/schedule';
import { dateText, type ClockCycle } from '@ab/time';
import { z } from 'zod';
import { clockIn, dateWithClock } from '@/core/lib/clock';
import { inviteError } from '@/meetings/invite/invite-text';
import { ApiError, t, locale } from '@ab/mobile-kit';

const errors: Record<string, string | undefined> = t.classroom.error;

/** Viewer's zone, Western digits. */
export function meetingWhen(iso: string, timeZone: string, cycle: ClockCycle): string {
  const at = new Date(iso);
  const day = dateText(at, { tz: timeZone, locale }, { day: 'numeric', month: 'short' });
  return dateWithClock(day, clockIn(at, timeZone, cycle));
}

const R = t.meetings.internal.refusal;

/** Refused join, in meeting words (not lesson ones); not open yet names the opening time. */
function refusal(
  code: string | null,
  opensAt: string | null,
  clock: { tz: string; cycle: ClockCycle },
) {
  if (code !== 'join_not_open_yet') return code === 'join_closed' ? R.closed : null;
  if (opensAt === null) return R.notOpen;
  return R.notOpenAt.replace('{when}', meetingWhen(opensAt, clock.tz, clock.cycle));
}

const opensAtBody = z.object({ opens_at: z.string() });

function opensAtOf(error: unknown): string | null {
  const parsed = error instanceof ApiError ? opensAtBody.safeParse(error.body) : null;
  return parsed?.success ? parsed.data.opens_at : null;
}

const isForbidden = (error: unknown): boolean => error instanceof ApiError && error.status === 403;

const otherError = (error: unknown): string =>
  isForbidden(error) ? t.classroom.error.forbidden : t.meetings.internal.actionError;

export function meetingError(error: unknown, cycle: ClockCycle, tz: string): string {
  const code = apiErrorCode(error);
  const meeting = refusal(code, opensAtOf(error), { tz, cycle });
  if (meeting) return meeting;
  if (code === null && isForbidden(error)) return R.forbidden;
  return errors[code ?? ''] || otherError(error);
}

/** A refused cancel reads in invite words; a refused end or new link in meeting words. */
export function manageError(
  failed: { plain: unknown; cancel: unknown },
  clock: { cycle: ClockCycle; tz: string },
): string | null {
  if (failed.cancel) return inviteError(failed.cancel);
  return failed.plain ? meetingError(failed.plain, clock.cycle, clock.tz) : null;
}

/** The confirm strip's tone: a destructive step is danger, otherwise quiet beside Enter. */
export function confirmTone(danger: boolean, canJoin: boolean): 'danger' | 'secondary' | undefined {
  if (danger) return 'danger';
  return canJoin ? 'secondary' : undefined;
}

export function meetingsBase(segment: string | undefined): string {
  if (segment === 'teacher') return '/teacher/more';
  if (segment === 'sales') return '/sales/more';
  if (segment === 'assistant') return '/assistant/lessons';
  return '/more/live';
}

/** Its creator or an admin may act on an open, uncancelled meeting; a scheduled one may move. */
export function manageOf(m: Pick<MeetingView, 'state' | 'can_manage' | 'cancelled_at' | 'starts_at'>): { manage: boolean; startsAt: string | null } {
  const manage = m.state === 'open' && m.can_manage && !m.cancelled_at;
  return { manage, startsAt: manage ? m.starts_at : null };
}
