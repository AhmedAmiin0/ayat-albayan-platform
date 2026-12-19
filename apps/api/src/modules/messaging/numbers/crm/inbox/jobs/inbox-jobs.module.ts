import { Module } from '@nestjs/common';
import { CrmInboxAccessModule } from '@/modules/messaging/numbers/crm/inbox/access';
import { InboxAutoAssignJob } from './inbox-auto-assign.job';
import { InboxJobsSettings } from './inbox-jobs.settings';
import { InboxSnoozeWakeJob } from './inbox-snooze-wake.job';

@Module({
  imports: [CrmInboxAccessModule],
  providers: [InboxSnoozeWakeJob, InboxAutoAssignJob, InboxJobsSettings],
})
export class InboxJobsModule {}
