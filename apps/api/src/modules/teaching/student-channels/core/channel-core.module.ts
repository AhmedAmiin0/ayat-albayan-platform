import { Module } from '@nestjs/common';
import { PortalModule } from '@/modules/people/portal';
import { TeachersModule } from '@/modules/people/teachers';
import { AccessDeps, ChannelAccess } from '@/modules/teaching/student-channels/channel-access';
import { ChannelPeopleRepo } from '@/modules/teaching/student-channels/channel-people.repo';
import { ChannelRepo } from '@/modules/teaching/student-channels/channel.repo';
import { FamilyChatSettings } from '@/modules/teaching/student-channels/family-chat.settings';
import { ChannelMedia } from '@/modules/teaching/student-channels/media/channel-media.service';

const CORE = [
  FamilyChatSettings,
  ChannelRepo,
  ChannelPeopleRepo,
  AccessDeps,
  ChannelAccess,
  ChannelMedia,
];

/** Who is in a chat and its files' links: shared by the thread and its saved media tabs. */
@Module({ imports: [PortalModule, TeachersModule], providers: CORE, exports: CORE })
export class ChannelCoreModule {}
