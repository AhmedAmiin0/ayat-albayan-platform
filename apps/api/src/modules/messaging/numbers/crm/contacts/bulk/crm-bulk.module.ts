import { Module } from '@nestjs/common';
import { ChatListsModule } from '@/modules/messaging/chat-lists';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmBulkController } from './crm-bulk.controller';
import { CrmBulkAssignService } from './crm-bulk-assign.service';
import { CrmBulkListService } from './crm-bulk-list.service';
import { CrmBulkTagsService } from './crm-bulk-tags.service';

/** ChatListsModule: today's chat lists and their repo, for «add to a chat list». */
@Module({
  imports: [CrmContactsAccessModule, ChatListsModule],
  controllers: [CrmBulkController],
  providers: [CrmBulkTagsService, CrmBulkAssignService, CrmBulkListService],
})
export class CrmBulkModule {}
