import { Module } from '@nestjs/common';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmFieldsController } from './crm-fields.controller';
import { CrmFieldsService } from './crm-fields.service';

@Module({
  imports: [CrmContactsAccessModule],
  controllers: [CrmFieldsController],
  providers: [CrmFieldsService],
})
export class CrmFieldsModule {}
