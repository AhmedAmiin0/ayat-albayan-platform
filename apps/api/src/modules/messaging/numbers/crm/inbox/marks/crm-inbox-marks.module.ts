import { Module } from '@nestjs/common';
import { CrmInboxAccessModule } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxMarksController } from './crm-inbox-marks.controller';
import { CrmInboxMarksService } from './crm-inbox-marks.service';

@Module({
  imports: [CrmInboxAccessModule],
  controllers: [CrmInboxMarksController],
  providers: [CrmInboxMarksService],
})
export class CrmInboxMarksModule {}
