import { Module } from '@nestjs/common';
import { ChannelCardsRepo } from './channel-cards.repo';
import { ChannelCards } from './channel-cards.service';
import { MeetingInviteListener } from './meeting-invite.listener';
import { RescheduleCardsRepo } from './reschedule-cards.repo';
import { RescheduleListenerDeps, RescheduleRequestListener } from './reschedule-request.listener';

/**
 * Lesson flow cards for the student channel and the listeners that post them (reschedule
 * requests, meeting invites): the lessons and classroom modules cannot import the student
 * channels, which reach them through the portal.
 */
@Module({
  providers: [
    ChannelCardsRepo,
    ChannelCards,
    RescheduleCardsRepo,
    RescheduleListenerDeps,
    RescheduleRequestListener,
    MeetingInviteListener,
  ],
  exports: [ChannelCards],
})
export class ChannelCardsModule {}
