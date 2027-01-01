import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { MeetingLivePush } from './meeting-live.push';

/** meeting_invite.created → the family of a student invited to a meeting that already runs. */
@Injectable()
export class MeetingLiveListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(MeetingLivePush) private readonly push: MeetingLivePush,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      'meeting_invite.created': ({ payload }) =>
        this.push.invited({ meetingId: payload.meeting_id, inviteeId: payload.invitee_id }),
    });
  }
}
