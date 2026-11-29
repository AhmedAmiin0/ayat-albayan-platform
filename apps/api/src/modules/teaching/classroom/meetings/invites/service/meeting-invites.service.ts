import {
  type MeetingInviteeInput,
  type MeetingInviteeView,
  type MeetingInviteResult,
  mayInvitePhones,
} from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { MeetingInviteFlow } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.flow';
import { visibleView } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.policy';
import {
  inviteSubject,
  resendDedupKey,
} from '@/modules/teaching/classroom/meetings/invites/meeting-invite.text';
import {
  toInviteeOptions,
  toInviteeView,
} from '@/modules/teaching/classroom/meetings/invites/meeting-invites.mapper';
import { MeetingInvitesDeps } from './meeting-invites.deps';

type PersonalSend = Parameters<MeetingInviteFlow['personal']>[0] & { dedupKey: string };

interface Target {
  user: AuthUser;
  id: string;
}

/** Meeting invitees (R-MEET-02): creator or admin only (403; 410 once ended); never a phone. */
@Injectable()
export class MeetingInvitesService {
  constructor(
    private readonly meetings: InternalMeetingsService,
    private readonly flow: MeetingInviteFlow,
    private readonly deps: MeetingInvitesDeps,
  ) {}

  async list(t: Target): Promise<MeetingInviteeView[]> {
    await this.meetings.managed(t);
    const seesAll = mayInvitePhones(t.user.role);
    return (await this.deps.invitees.forMeeting(t.id)).map((r) =>
      visibleView(toInviteeView(r), seesAll),
    );
  }

  async add(
    t: Target & { invitees: MeetingInviteeInput[] },
    now = new Date(),
  ): Promise<MeetingInviteResult[]> {
    const { invitees } = t;
    const { row, win } = await this.meetings.managedOpen(t, now);
    const resolved = await this.deps.resolver.resolve({ user: t.user, invitees });
    const policy = await this.deps.resolver.policy(t.user);
    return this.flow.invite({
      meeting: row,
      actorId: t.user.id,
      invitees: resolved,
      win,
      now,
      policy,
    });
  }

  /** Resend: a retried request id whose text was already queued sends and rotates nothing. */
  async resend(
    t: Target & { inviteeId: string; clientRequestId: string },
    now = new Date(),
  ): Promise<MeetingInviteResult> {
    const { clientRequestId } = t;
    const { row, win } = await this.meetings.managedOpen(t, now);
    const invitee = await this.deps.invitees.byId(row.id, t.inviteeId);
    if (!invitee || invitee.status === 'cancelled') throw notFound('invitee_not_found');
    await this.deps.resolver.assertMayReach(t.user, invitee);
    const policy = await this.deps.resolver.policy(t.user);
    const run = { meeting: row, actorId: t.user.id, win, now, policy };
    if (invitee.kind === 'staff') {
      return this.flow.staff({
        run,
        invitee,
        dedupKey: `${inviteSubject(row.id, row.starts_at)}:resend:${clientRequestId}`,
      });
    }
    const v = { meetingId: row.id, phone: invitee.phone_e164 ?? '', startsAt: row.starts_at };
    return this.resendPersonal({ run, invitee, dedupKey: resendDedupKey(v, clientRequestId) });
  }

  /** A chat resend counts towards the daily limit; one already queued under its key is a no-op. */
  private async resendPersonal(send: PersonalSend): Promise<MeetingInviteResult> {
    const { run, invitee, dedupKey } = send;
    if (!run.policy.mayChat(invitee.phone_e164 ?? '')) return this.flow.personal(send);
    if (await this.deps.invitees.queued(dedupKey))
      return {
        ...visibleView(toInviteeView(invitee), run.policy.seesAll),
        link: null,
        invitation_text: null,
      };
    await this.flow.assertDailyLimit({ actorId: run.actorId, now: run.now, adding: 1 });
    const result = await this.flow.personal(send);
    this.flow.kickIfSent([result]);
    return result;
  }

  async options(user: AuthUser, { q }: { q?: string }) {
    const scope = await this.deps.resolver.scopeOf(user);
    const [staff, students] = await Promise.all([
      this.deps.picks.staff({ ...(q ? { q } : {}) }),
      this.deps.picks.students({ scope, ...(q ? { q } : {}) }),
    ]);
    return toInviteeOptions({ staff: staff.filter((s) => s.id !== user.id), students });
  }
}
