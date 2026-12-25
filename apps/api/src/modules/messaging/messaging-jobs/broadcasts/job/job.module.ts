import { Module } from '@nestjs/common';
import { BroadcastAccessModule } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastRunRepo } from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { BroadcastPass } from './broadcast-pass';
import { CrmBroadcastsJob } from './crm-broadcasts.job';

@Module({
  imports: [BroadcastAccessModule],
  providers: [BroadcastRunRepo, BroadcastPass, CrmBroadcastsJob],
  exports: [CrmBroadcastsJob],
})
export class BroadcastJobModule {}
