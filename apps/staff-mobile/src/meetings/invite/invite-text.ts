import { apiErrorCode } from '@ab/client-core';
import type { MeetingInviteResult, MeetingInviteStatus, MeetingView } from '@ab/schedule';
import { dateText, type ClockCycle } from '@ab/time';
import { whenIn } from '@/core/lib/clock';
import { t, locale, cityOf } from '@ab/mobile-kit';

const L = t.meetingInvites;
const errors: Record<string, string | undefined> = L.errors;
/** Codes the meetings API shares with the room (410 on cancel after it ended), like web EXTRA. */
const extra: Record<string, string | undefined> = {
  meeting_ended: t.classroom.error.meeting_ended,
};


export function scheduleLine(meeting: Pick<MeetingView, 'starts_at'>, tz: string, cycle: ClockCycle): string {
  return meeting.starts_at ? L.list.scheduledFor.replace('{when}', whenIn(new Date(meeting.starts_at), tz, cycle)) : L.list.instant;
}

/** Null unless a scheduled meeting's room is not open yet. */
export function opensLine(meeting: Pick<MeetingView, 'window' | 'cancelled_at' | 'state'>, tz: string, cycle: ClockCycle): string | null {
  if (meeting.cancelled_at || meeting.state !== 'open' || meeting.window?.state !== 'early') return null;
  return L.list.opensAt.replace('{when}', whenIn(new Date(meeting.window.opens_at), tz, cycle));
}

export const tzNote = (tz: string): string => L.tzNote.replace('{tz}', cityOf(tz));

export const minutesText = (n: number): string => L.minutes.replace('{n}', String(n));

type Outcome = Pick<MeetingInviteResult, 'status' | 'channel'> & { error_code?: string | null };
/** The creator may not send WhatsApp: the invitation is a link to share. */
const linkOnly = (r: Outcome): boolean => r.error_code === 'chat_not_allowed';

const RESULT_LABEL: Record<MeetingInviteStatus, (r: Outcome) => string> = {
  sent: (r) => (r.channel === 'in_app' ? L.results.inApp : L.results.sent),
  window_closed: (r) => (linkOnly(r) ? L.results.linkOnly : L.results.windowClosed),
  failed: (r) => (r.error_code === 'invite_limit' ? L.results.inviteLimit : L.results.failed),
  cancelled: () => L.results.cancelled,
  pending: () => L.results.pending,
};

export const resultLabel = (r: Outcome): string => RESULT_LABEL[r.status](r);

/** Why nothing went out on WhatsApp (a window_closed result), or null. */
export function notSentHint(r: Outcome): string | null {
  if (r.status !== 'window_closed') return null;
  return linkOnly(r) ? L.results.linkOnlyHint : L.results.windowClosedHint;
}

/** A refused invite call: the API's `code` in words when there is one, else `fallback`. */
export function inviteError(error: unknown, fallback: string = L.error): string {
  const code = apiErrorCode(error) ?? '';
  return errors[code] ?? extra[code] ?? fallback;
}

const CHIP = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** A calendar day formatted at UTC noon. */
export function dayChipLabel(date: string, isToday: boolean): string {
  if (isToday) return L.mobile.today;
  return dateText(new Date(`${date}T12:00:00Z`), { tz: 'UTC', locale }, CHIP).replace(/[،,]\s*/, ' ');
}
