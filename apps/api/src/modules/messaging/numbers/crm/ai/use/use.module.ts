import { Module } from '@nestjs/common';
import { AnswersRepo } from '@/modules/messaging/numbers/crm/ai/store';
import { CrmGateModule } from '@/modules/messaging/numbers/crm/gate';
import { UseController } from './use.controller';
import { UseService } from './use.service';

@Module({
  imports: [CrmGateModule],
  controllers: [UseController],
  providers: [AnswersRepo, UseService],
})
export class UseModule {}
