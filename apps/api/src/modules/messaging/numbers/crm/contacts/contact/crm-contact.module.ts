import { Module } from '@nestjs/common';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactController } from './crm-contact.controller';
import { CrmContactDetailReader } from './crm-contact-detail.reader';
import { CrmContactValuesService } from './crm-contact-values.service';
import { CrmContactWritesService } from './crm-contact-writes.service';

@Module({
  imports: [CrmContactsAccessModule],
  controllers: [CrmContactController],
  providers: [CrmContactDetailReader, CrmContactWritesService, CrmContactValuesService],
})
export class CrmContactModule {}
