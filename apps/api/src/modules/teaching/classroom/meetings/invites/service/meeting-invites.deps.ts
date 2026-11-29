import { Injectable } from '@nestjs/common';
import { MeetingInviteeRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.repo';
import { MeetingInviteeResolver } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.resolver';
import { MeetingInviteesRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';

/** What MeetingInvitesService reads (one injectable, so constructors stay at ≤ 3 params). */
@Injectable()
export class MeetingInvitesDeps {
  constructor(
    readonly resolver: MeetingInviteeResolver,
    readonly picks: MeetingInviteeRepo,
    readonly invitees: MeetingInviteesRepo,
  ) {}
}
