import { Module } from '@nestjs/common';
import { BroadcastAccessModule } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastDraftController } from './broadcast-draft.controller';
import { BroadcastDraftService } from './broadcast-draft.service';

@Module({
  imports: [BroadcastAccessModule],
  controllers: [BroadcastDraftController],
  providers: [BroadcastDraftService],
})
export class BroadcastDraftModule {}
