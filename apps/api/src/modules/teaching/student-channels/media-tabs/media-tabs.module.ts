import { Module } from '@nestjs/common';
import { ChannelCoreModule } from '@/modules/teaching/student-channels/channel-core.module';
import { ChannelMediaTabsController } from './media-tabs.controller';
import { ChannelMediaTabsRepo } from './media-tabs.repo';
import { ChannelMediaTabs } from './media-tabs.service';
import { LessonResourceLinks } from './resource-links';

/** A chat's saved media tabs (docs/72 Part 7 item 6); StorageService comes from a global module. */
@Module({
  imports: [ChannelCoreModule],
  controllers: [ChannelMediaTabsController],
  providers: [ChannelMediaTabsRepo, ChannelMediaTabs, LessonResourceLinks],
})
export class ChannelMediaTabsModule {}
