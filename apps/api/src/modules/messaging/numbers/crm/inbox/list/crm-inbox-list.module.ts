import { Module } from '@nestjs/common';
import { CrmInboxAccessModule } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxListController } from './crm-inbox-list.controller';
import { CrmInboxListService } from './crm-inbox-list.service';

@Module({
  imports: [CrmInboxAccessModule],
  controllers: [CrmInboxListController],
  providers: [CrmInboxListService],
})
export class CrmInboxListModule {}
