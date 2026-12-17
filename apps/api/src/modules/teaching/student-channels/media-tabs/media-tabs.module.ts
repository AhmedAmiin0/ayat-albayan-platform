import { Module } from '@nestjs/common';
import { ChannelCoreModule } from '@/modules/teaching/student-channels/core';
import { LessonResourceSignerModule } from '@/modules/teaching/student-recordings';
import { ChannelMediaTabsController } from './media-tabs.controller';
import { ChannelMediaTabsRepo } from './media-tabs.repo';
import { ChannelMediaTabs } from './media-tabs.service';

/** A chat's saved media tabs (docs/72 Part 7 item 6); StorageService comes from a global module. */
@Module({
  imports: [ChannelCoreModule, LessonResourceSignerModule],
  controllers: [ChannelMediaTabsController],
  providers: [ChannelMediaTabsRepo, ChannelMediaTabs],
})
export class ChannelMediaTabsModule {}
