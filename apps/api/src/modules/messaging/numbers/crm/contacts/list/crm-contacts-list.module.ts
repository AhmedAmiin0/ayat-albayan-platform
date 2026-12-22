import { Module } from '@nestjs/common';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactsListController } from './crm-contacts-list.controller';
import { CrmContactsListService } from './crm-contacts-list.service';

@Module({
  imports: [CrmContactsAccessModule],
  controllers: [CrmContactsListController],
  providers: [CrmContactsListService],
})
export class CrmContactsListModule {}
