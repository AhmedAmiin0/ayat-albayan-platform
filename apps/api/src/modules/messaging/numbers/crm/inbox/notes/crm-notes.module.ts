import { Module } from '@nestjs/common';
import { CrmInboxAccessModule } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmNotesController } from './crm-notes.controller';
import { CrmNotesService } from './crm-notes.service';
import { InboxMentionListener } from './inbox-mention.listener';

/** PushService and the event listeners come from the global modules. */
@Module({
  imports: [CrmInboxAccessModule],
  controllers: [CrmNotesController],
  providers: [CrmNotesService, InboxMentionListener],
})
export class CrmNotesModule {}
