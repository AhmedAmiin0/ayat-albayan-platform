import { Module } from '@nestjs/common';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmMergeController } from './crm-merge.controller';
import { CrmMergeService } from './crm-merge.service';

@Module({
  imports: [CrmContactsAccessModule],
  controllers: [CrmMergeController],
  providers: [CrmMergeService],
})
export class CrmMergeModule {}
