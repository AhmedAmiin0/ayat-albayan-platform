import { Module } from '@nestjs/common';
import { FollowUpTiming, FollowUpsSettings } from '@/modules/messaging/follow-ups';
import { AutomationsStoreModule } from '@/modules/messaging/numbers/crm/automations/store';
import { CrmGateModule } from '@/modules/messaging/numbers/crm/gate';
import { AutomationsAccess } from './automations-access';
import { AutomationsDay } from './automations-day';
import { AutomationsSettings } from './automations.settings';
import { PassReads } from './pass-reads';

const SHARED = [AutomationsAccess, AutomationsDay, PassReads];

/** What every automations unit injects: the repos, the rights, the day, the reads and the gate. */
@Module({
  imports: [AutomationsStoreModule, CrmGateModule],
  providers: [...SHARED, AutomationsSettings, FollowUpTiming, FollowUpsSettings],
  exports: [AutomationsStoreModule, CrmGateModule, ...SHARED],
})
export class AutomationsAccessModule {}
