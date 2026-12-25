import { Module } from '@nestjs/common';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';
import { AnswerModule } from '@/modules/messaging/numbers/crm/ai/answer';
import {
  AnswersChatRepo,
  AnswersRepo,
  KnowledgeRepo,
} from '@/modules/messaging/numbers/crm/ai/store';
import { CrmInboxAccessModule } from '@/modules/messaging/numbers/crm/inbox/access';
import { AnswerFlow } from './answer-flow.service';
import { DraftController } from './draft.controller';
import { DraftService } from './draft.service';
import { AnswerStateService } from './state.service';
import { TryService } from './try.service';

/** The inbox's write check and the section gate come with CrmInboxAccessModule. */
@Module({
  imports: [AnswerModule, CrmInboxAccessModule],
  controllers: [DraftController],
  providers: [
    ...[AnswersChatRepo, AnswersRepo, KnowledgeRepo, RateLimitRepo],
    ...[AnswerFlow, DraftService, TryService, AnswerStateService],
  ],
})
export class DraftModule {}
