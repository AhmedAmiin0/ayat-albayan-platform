import { Module } from '@nestjs/common';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmTagsController } from './crm-tags.controller';
import { CrmTagsService } from './crm-tags.service';

@Module({
  imports: [CrmContactsAccessModule],
  controllers: [CrmTagsController],
  providers: [CrmTagsService],
})
export class CrmTagsModule {}
