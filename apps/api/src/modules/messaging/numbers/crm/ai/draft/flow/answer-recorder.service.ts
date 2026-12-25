import type { CrmAnswerReply } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import type { AnswerKnowledge } from '@/modules/messaging/numbers/crm/ai/answer';
import {
  type AnswerRow,
  AnswersRepo,
  KnowledgeRepo,
} from '@/modules/messaging/numbers/crm/ai/store';
import { replyOf } from './answer-reply.mapper';
import { answerWriteOf } from './answer-write.mapper';
import type { AnswerOutcome, AnswerRun } from './flow.types';

/** One row and one audit entry per draft or trial (no client text in the audit). */
@Injectable()
export class AnswerRecorder {
  constructor(
    private readonly answers: AnswersRepo,
    private readonly knowledge: KnowledgeRepo,
    private readonly audit: AuditService,
  ) {}

  prior(requestId: string): Promise<AnswerRow | null> {
    return this.answers.byRequest(requestId);
  }

  /** A stored reply again, with the titles of its texts that still exist. */
  async replay(row: AnswerRow): Promise<CrmAnswerReply> {
    return replyOf(row, await this.knowledge.titles(row.sources));
  }

  async record(run: AnswerRun, o: AnswerOutcome): Promise<CrmAnswerReply> {
    const row = await this.answers.add(answerWriteOf(run, o));
    await this.audit.record({
      actorId: run.user.id,
      entity: 'crm_ai_answers',
      entityId: row.id,
      action: `answer_${run.mode}`,
      after: { conversation_id: run.conversationId, state: o.state, reason: row.reason },
    });
    const used: readonly AnswerKnowledge[] = o.state === 'shown' ? o.sources : [];
    return replyOf(row, used);
  }
}
