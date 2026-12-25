import { Module } from '@nestjs/common';
import { KnowledgeRepo } from '@/modules/messaging/numbers/crm/ai/store';
import { CrmGateModule } from '@/modules/messaging/numbers/crm/gate';
import { KnowledgeController } from './knowledge.controller';
import { KnowledgeService } from './knowledge.service';

@Module({
  imports: [CrmGateModule],
  controllers: [KnowledgeController],
  providers: [KnowledgeRepo, KnowledgeService],
})
export class KnowledgeModule {}
