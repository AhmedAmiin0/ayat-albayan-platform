import {
  type MeetingInviteeInput,
  type MeetingInviteeView,
  type MeetingInviteResult,
  mayInvitePhones,
  meetingInviteeKindSchema,
} from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { assertMayInvite, mayInviteKind } from '@/modules/teaching/classroom/meetings/schedule/meeting-grants';
import { MeetingInviteFlow } from './meeting-invite.flow';
import { visibleView } from './meeting-invite.policy';
import { inviteSubject, resendDedupKey } from './meeting-invite.text';
import { MeetingInviteeRepo } from './meeting-invitee.repo';
import { MeetingInviteeResolver } from './meeting-invitee.resolver';
import { MeetingInviteesRepo } from './meeting-invitees.repo';
import { toInviteeOptions, toInviteeView } from './meeting-invites.mapper';
import { MeetingLinks } from './meeting-links';

/** What MeetingInvitesService reads (one injectable, so its own constructor stays small). */
@Injectable()
export class MeetingInvitesDeps {
  constructor(
    readonly resolver: MeetingInviteeResolver,
    readonly picks: MeetingInviteeRepo,
    readonly invitees: MeetingInviteesRepo,
    readonly links: MeetingLinks,
  ) {}
}

type Target = { user: AuthUser; id: string };

/**
 * Meeting invitees (R-MEET-02): creator or admin only (403; 410 once ended); never a phone. A
 * teacher invites staff and students only with meetings.invite_staff / invite_students.
 */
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
    return (await this.deps.invitees.forMeeting(t.id)).map((r) => visibleView(toInviteeView(r), seesAll));
  }

  async add(
    t: Target & { invitees: MeetingInviteeInput[] },
    now = new Date(),
  ): Promise<MeetingInviteResult[]> {
    const { invitees } = t;
    const { row, win } = await this.meetings.managedOpen(t, now);
    assertMayInvite(t.user, invitees.map((i) => i.kind));
    const resolved = await this.deps.resolver.resolve({ user: t.user, invitees });
    const policy = await this.deps.resolver.policy(t.user);
    const teachers = await this.deps.links.teachers(resolved);
    const run = { meeting: row, actorId: t.user.id, win, now, policy, teachers };
    return this.flow.invite({ ...run, invitees: resolved });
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
    assertMayInvite(t.user, [meetingInviteeKindSchema.parse(invitee.kind)]);
    const policy = await this.deps.resolver.policy(t.user);
    const { kind, profile_id: profileId, phone_e164: phone } = invitee;
    const teachers = await this.deps.links.teachers([{ kind, profileId, phone }]);
    const run = { meeting: row, actorId: t.user.id, win, now, policy, teachers };
    if (invitee.kind === 'staff') {
      return this.flow.staff({ run, invitee, dedupKey: `${inviteSubject(row.id, row.starts_at)}:resend:${clientRequestId}` });
    }
    const v = { meetingId: row.id, phone: invitee.phone_e164 ?? '', startsAt: row.starts_at };
    const dedupKey = resendDedupKey(v, clientRequestId);
    if (!policy.mayChat(v.phone)) return this.flow.personal({ run, invitee, dedupKey });
    if (await this.deps.invitees.queued(dedupKey)) return { ...visibleView(toInviteeView(invitee), policy.seesAll), link: null, invitation_text: null };
    await this.flow.assertDailyLimit({ actorId: t.user.id, now, adding: 1 });
    const result = await this.flow.personal({ run, invitee, dedupKey });
    this.flow.kickIfSent([result]);
    return result;
  }

  async options(user: AuthUser, { q }: { q?: string }) {
    const scope = await this.deps.resolver.scopeOf(user);
    const [staff, students] = await Promise.all([
      mayInviteKind(user, 'staff') ? this.deps.picks.staff({ ...(q ? { q } : {}) }) : [],
      mayInviteKind(user, 'student') ? this.deps.picks.students({ scope, ...(q ? { q } : {}) }) : [],
    ]);
    return toInviteeOptions({ staff: staff.filter((s) => s.id !== user.id), students });
  }
}
