import { Module } from '@nestjs/common';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmViewsController } from './crm-views.controller';
import { CrmViewsService } from './crm-views.service';

@Module({
  imports: [CrmContactsAccessModule],
  controllers: [CrmViewsController],
  providers: [CrmViewsService],
})
export class CrmViewsModule {}
