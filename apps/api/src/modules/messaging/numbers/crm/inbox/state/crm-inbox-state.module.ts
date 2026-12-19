import { Module } from '@nestjs/common';
import { CrmInboxAccessModule } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxStateController } from './crm-inbox-state.controller';
import { CrmInboxStateReader } from './crm-inbox-state.reader';
import { CrmInboxStateService } from './crm-inbox-state.service';

@Module({
  imports: [CrmInboxAccessModule],
  controllers: [CrmInboxStateController],
  providers: [CrmInboxStateService, CrmInboxStateReader],
  exports: [CrmInboxStateReader],
})
export class CrmInboxStateModule {}
