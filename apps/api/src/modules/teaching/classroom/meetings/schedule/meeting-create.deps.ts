import { Injectable } from '@nestjs/common';
import { MeetingInviteFlow } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.flow';
import { MeetingInviteeResolver } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.resolver';
import { MeetingInviteesRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';

/** The services MeetingCreateService talks to, in one injectable to keep its constructor small. */
@Injectable()
export class MeetingCreateDeps {
  constructor(
    readonly resolver: MeetingInviteeResolver,
    readonly flow: MeetingInviteFlow,
    readonly invitees: MeetingInviteesRepo,
  ) {}
}
