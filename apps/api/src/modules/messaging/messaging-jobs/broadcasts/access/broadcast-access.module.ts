import { Module } from '@nestjs/common';
import { CrmGateModule } from '@/modules/messaging/numbers';
import {
  CrmBroadcastReadsRepo,
  CrmBroadcastsRepo,
} from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { BroadcastAccess } from './broadcast-access';
import { BroadcastsSettings } from './broadcasts.settings';

const REPOS = [CrmBroadcastsRepo, CrmBroadcastReadsRepo];

/** What every campaigns feature module injects: the repos, the access rule and the gate. */
@Module({
  imports: [CrmGateModule],
  providers: [...REPOS, BroadcastAccess, BroadcastsSettings],
  exports: [...REPOS, BroadcastAccess, BroadcastsSettings, CrmGateModule],
})
export class BroadcastAccessModule {}
