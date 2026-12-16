import { Module } from '@nestjs/common';
import { PortalModule } from '@/modules/people/portal';
import { TeachersModule } from '@/modules/people/teachers';
import { AccessDeps, ChannelAccess } from './channel-access';
import { ChannelPeopleRepo } from './channel-people.repo';
import { ChannelRepo } from './channel.repo';
import { FamilyChatSettings } from './family-chat.settings';
import { ChannelMedia } from './media/channel-media.service';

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
