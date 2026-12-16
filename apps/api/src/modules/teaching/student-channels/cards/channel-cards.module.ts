import { Module } from '@nestjs/common';
import { ChannelCardsRepo } from './channel-cards.repo';
import { ChannelCards } from './channel-cards.service';
import { RescheduleCardsRepo } from './reschedule-cards.repo';
import { RescheduleRequestListener } from './reschedule-request.listener';

/**
 * Lesson flow cards for the student channel; imported by the lesson modules that post them. The
 * reschedule request listener lives here: the lessons modules cannot import the student channels
 * (the channels reach the lessons through the portal).
 */
@Module({
  providers: [ChannelCardsRepo, ChannelCards, RescheduleCardsRepo, RescheduleRequestListener],
  exports: [ChannelCards],
})
export class ChannelCardsModule {}
