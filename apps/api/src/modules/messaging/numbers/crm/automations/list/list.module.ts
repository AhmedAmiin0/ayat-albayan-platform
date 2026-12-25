import { Module } from '@nestjs/common';
import { AutomationsAccessModule } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationEditorModule } from '@/modules/messaging/numbers/crm/automations/editor';
import { AutomationsListController } from './automations-list.controller';
import { AutomationsListService } from './automations-list.service';

@Module({
  imports: [AutomationsAccessModule, AutomationEditorModule],
  controllers: [AutomationsListController],
  providers: [AutomationsListService],
})
export class AutomationsListModule {}
