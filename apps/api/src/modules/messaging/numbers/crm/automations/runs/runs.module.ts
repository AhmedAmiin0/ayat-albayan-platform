import { Module } from '@nestjs/common';
import { AutomationsAccessModule } from '@/modules/messaging/numbers/crm/automations/access';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { AutomationRunsController } from './automation-runs.controller';
import { AutomationRunsService } from './automation-runs.service';

@Module({
  imports: [AutomationsAccessModule, CrmContactsAccessModule],
  controllers: [AutomationRunsController],
  providers: [AutomationRunsService],
})
export class AutomationRunsModule {}
