import { meetingState, type UpdateMeeting } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { ar } from '@/common/infra/i18n/server-text';
import { meetingEnded } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.join.service';
import {
  InternalMeetingsRepo,
  type MeetingRow,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { inviteSubject } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.text';
import type { StoredInvitee } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';
import { tellCancelled } from './meeting-cancel.notice';
import { MeetingScheduleDeps } from './meeting-schedule.deps';
import { rescheduleTimes, timesPatch } from './meeting-schedule.rules';

/** Same instant? '+00:00' (PostgREST) and '.000Z' (the API) spell one time two ways. */
export const sameInstant = (a: string | null, b: string | null): boolean =>
  a !== null && b !== null && Date.parse(a) === Date.parse(b);

/** The new start of a real move (another instant), null when the start stays. */
export const movedStart = (
  times: { startsAt: string | null } | null,
  from: string | null,
): string | null => (times?.startsAt && !sameInstant(times.startsAt, from) ? times.startsAt : null);

/** R-MEET-01: a real move re-notifies staff; cancelling twice is a no-op; ended answers 410. */
@Injectable()
export class MeetingScheduleService {
  constructor(
    private readonly meetings: InternalMeetingsService,
    private readonly queries: InternalMeetingsRepo,
    private readonly deps: MeetingScheduleDeps,
  ) {}

  async update(
    input: { user: AuthUser; id: string; patch: UpdateMeeting },
    now = new Date(),
  ): Promise<void> {
    const { row } = await this.meetings.managedOpen(input, now);
    const times = rescheduleTimes(row, input.patch, now);
    const title = input.patch.title ?? row.title;
    await this.queries.update(row.id, { title, ...timesPatch(times) });
    const startsAt = movedStart(times, row.starts_at);
    if (startsAt) await this.tellMoved({ id: row.id, title, starts_at: startsAt }, now);
  }

  async cancel(input: { user: AuthUser; id: string }, now = new Date()): Promise<void> {
    const row = await this.meetings.managed(input);
    if (row.cancelled_at) return;
    if (await this.ended(row, now)) throw meetingEnded();
    if (!(await this.queries.cancel(row.id, now.toISOString()))) return;
    this.meetings.closeRoom(row.id, now);
    await this.deps.invitees.clearTokens(row.id);
    await this.deps.invitees.dropQueuedInvites(row.id);
    const queued = await tellCancelled({ deps: this.deps, row, user: input.user, now });
    if (queued) this.deps.sender.kick();
  }

  private async ended(row: MeetingRow, now: Date): Promise<boolean> {
    return (
      Boolean(row.ends_at) || meetingState(row, now, await this.queries.joinWindow()) === 'ended'
    );
  }

  private async tellMoved(
    meeting: { id: string; title: string; starts_at: string },
    now: Date,
  ): Promise<void> {
    await this.markStale(meeting.id, await this.deps.invitees.dropQueuedInvites(meeting.id));
    const subject = `${inviteSubject(meeting.id, meeting.starts_at)}:moved:${now.toISOString()}`;
    const title = ar.meetingInvites.push.rescheduled;
    for (const invitee of await this.staff(meeting.id)) {
      await this.deps.sender.staff({ meeting, invitee, subject, title });
    }
  }

  private async staff(meetingId: string): Promise<StoredInvitee[]> {
    return (await this.deps.invitees.forMeeting(meetingId)).filter(
      (i) => i.kind === 'staff' && i.status !== 'cancelled',
    );
  }

  /** A new time dropped these phones' queued texts: an invitee with none sent reads failed. */
  private async markStale(meetingId: string, dropped: readonly string[]): Promise<void> {
    if (dropped.length === 0) return;
    const delivered = await this.deps.invitees.deliveredPhones(meetingId);
    const stale = (await this.deps.invitees.forMeeting(meetingId)).filter(
      (i) =>
        i.kind !== 'staff' &&
        i.status !== 'cancelled' &&
        dropped.includes(i.phone_e164 ?? '') &&
        !delivered.has(i.phone_e164 ?? ''),
    );
    for (const i of stale)
      await this.deps.invitees.update(i.id, {
        status: 'failed',
        error_code: 'stale',
        sent_at: null,
      });
  }
}
