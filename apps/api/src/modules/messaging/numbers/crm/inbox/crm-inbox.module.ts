import { Module } from '@nestjs/common';
import { InboxJobsModule } from './jobs';
import { CrmInboxListModule } from './list';
import { CrmInboxMarksModule } from './marks';
import { CrmNotesModule } from './notes';
import { CrmInboxStateModule } from './state';

/**
 * The gated CRM inbox (docs/77-crm-inbox-plan Task 4): every route behind @CrmSection('inbox')
 * (404 while crm_inbox_enabled is off) and the shared route's permission. Today's /threads
 * routes never reach this module.
 */
@Module({
  imports: [
    ...[CrmInboxListModule, CrmInboxStateModule, CrmNotesModule, CrmInboxMarksModule],
    InboxJobsModule,
  ],
})
export class CrmInboxModule {}
