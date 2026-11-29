import { Injectable } from '@nestjs/common';
import { MeetingInviteSender } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.sender';
import { MeetingInviteeResolver } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.resolver';
import { MeetingInviteesRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';

/** The invitation side of scheduling, in one injectable to keep the service constructor small. */
@Injectable()
export class MeetingScheduleDeps {
  constructor(
    readonly invitees: MeetingInviteesRepo,
    readonly sender: MeetingInviteSender,
    readonly resolver: MeetingInviteeResolver,
  ) {}
}
