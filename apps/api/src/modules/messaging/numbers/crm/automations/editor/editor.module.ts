import { Module } from '@nestjs/common';
import { AutomationsAccessModule } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationEditorController } from './automation-editor.controller';
import { AutomationEditorService } from './automation-editor.service';
import { PublishFactsReader } from './publish-facts';

@Module({
  imports: [AutomationsAccessModule],
  controllers: [AutomationEditorController],
  providers: [AutomationEditorService, PublishFactsReader],
  exports: [AutomationEditorService],
})
export class AutomationEditorModule {}
