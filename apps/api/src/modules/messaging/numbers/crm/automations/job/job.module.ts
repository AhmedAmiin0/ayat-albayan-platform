import { Module } from '@nestjs/common';
import { AutomationsAccessModule } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationEditorModule } from '@/modules/messaging/numbers/crm/automations/editor';
import { BusyStop } from './busy-stop';
import { CrmAutomationsJob } from './crm-automations.job';
import { PassWriters } from './pass-writers';
import { StopBellsService } from './stop-bells';

/** The pass and its bells; QUEUE_CHAT_MESSAGE comes from the global WhatsappModule. */
@Module({
  imports: [AutomationsAccessModule, AutomationEditorModule],
  providers: [CrmAutomationsJob, BusyStop, StopBellsService, PassWriters],
  exports: [CrmAutomationsJob],
})
export class AutomationsJobModule {}
