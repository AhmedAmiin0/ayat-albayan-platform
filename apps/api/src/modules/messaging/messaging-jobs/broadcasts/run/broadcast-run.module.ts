import { Module } from '@nestjs/common';
import { BroadcastAccessModule } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastJobModule } from '@/modules/messaging/messaging-jobs/broadcasts/job';
import { BroadcastRunRepo } from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { BroadcastReady } from './broadcast-ready';
import { BroadcastRunController } from './broadcast-run.controller';
import { BroadcastRunService } from './broadcast-run.service';

@Module({
  imports: [BroadcastAccessModule, BroadcastJobModule],
  controllers: [BroadcastRunController],
  providers: [BroadcastRunRepo, BroadcastReady, BroadcastRunService],
})
export class BroadcastRunModule {}
