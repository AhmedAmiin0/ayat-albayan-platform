import { Module } from '@nestjs/common';
import { BroadcastAccessModule } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastTemplatesService } from './broadcast-templates.service';
import { BroadcastsListController } from './broadcasts-list.controller';
import { BroadcastsListService } from './broadcasts-list.service';

@Module({
  imports: [BroadcastAccessModule],
  controllers: [BroadcastsListController],
  providers: [BroadcastsListService, BroadcastTemplatesService],
})
export class BroadcastsListModule {}
