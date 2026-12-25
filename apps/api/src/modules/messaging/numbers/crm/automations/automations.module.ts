import { Module } from '@nestjs/common';
import { AutomationsAccessModule } from './access';
import { AutomationEditorModule } from './editor';
import { AutomationsJobModule } from './job';
import { AutomationsListModule } from './list';
import { AutomationStartsListener } from './listeners';
import { AutomationRunsModule } from './runs';
import { AutomationBeforeSend } from './send-check';
import { AutomationTestModule } from './test';

/**
 * Automations (docs/77-crm-automations-plan): every route behind @CrmSection('automations'), the
 * job, the listeners and the send check. With crm_automations_enabled off nothing here answers,
 * runs, starts or sends.
 */
@Module({
  imports: [
    ...[AutomationsAccessModule, AutomationEditorModule, AutomationsJobModule],
    ...[AutomationsListModule, AutomationRunsModule, AutomationTestModule],
  ],
  providers: [AutomationStartsListener, AutomationBeforeSend],
})
export class CrmAutomationsModule {}
