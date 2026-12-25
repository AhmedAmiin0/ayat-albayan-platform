import { Module } from '@nestjs/common';
import { AutomationsAccessModule } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationsJobModule } from '@/modules/messaging/numbers/crm/automations/job';
import { AutomationTestController } from './automation-test.controller';
import { AutomationTestService } from './automation-test.service';

@Module({
  imports: [AutomationsAccessModule, AutomationsJobModule],
  controllers: [AutomationTestController],
  providers: [AutomationTestService],
})
export class AutomationTestModule {}
