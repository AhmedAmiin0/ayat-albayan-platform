import { Module } from '@nestjs/common';
import { ChannelCardsRepo } from './channel-cards.repo';
import { ChannelCards } from './channel-cards.service';
import { MeetingInviteListener } from './meeting-invite.listener';

/**
 * Lesson flow cards for the student channel; imported by the lesson modules that post them. Also
 * listens for meeting invites (MeetingInviteListener).
 */
@Module({
  providers: [ChannelCardsRepo, ChannelCards, MeetingInviteListener],
  exports: [ChannelCards],
})
export class ChannelCardsModule {}
