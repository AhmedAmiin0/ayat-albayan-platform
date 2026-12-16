import { Module } from '@nestjs/common';
import { ChannelCardsRepo } from './channel-cards.repo';
import { ChannelCards } from './channel-cards.service';

/** Lesson flow cards for the student channel; imported by the lesson modules that post them. */
@Module({ providers: [ChannelCardsRepo, ChannelCards], exports: [ChannelCards] })
export class ChannelCardsModule {}
