import type { CrmAnswerReply } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { AnswerRegistry, type AnswerKnowledge } from '@/modules/messaging/numbers/crm/ai/answer';
import { AnswersSettings } from '@/modules/messaging/numbers/crm/ai/settings';
import { AnswersRepo, KnowledgeRepo } from '@/modules/messaging/numbers/crm/ai/store';
import { failureError } from './answer-failures';
import { answerOutcome } from './answer-outcome';
import { replyOf } from './answer-reply.mapper';
import { handOverReason } from '@/modules/messaging/numbers/crm/ai/draft/checks';
import type { AnswerOutcome, AnswerRun } from './draft.types';
import { answerInstructions } from './instructions';
import { questionOf } from '@/modules/messaging/numbers/crm/ai/draft/outgoing';

/** The provider's whole call, retry included, ends before this (docs/77 §8). */
const DEADLINE_MS = 45_000;
const MAX_TOKENS = 2000;
const TEXTS_OFFERED = 3;

const none = { tokensIn: 0, tokensOut: 0 };

/**
 * One draft or trial: our own hand-over check, the texts for the question, one provider call,
 * the checks after it, then one row and one audit entry. A failure records nothing, retries
 * nothing in the background, and logs its kind only.
 */
@Injectable()
export class AnswerFlow {
  private readonly log = new Logger(AnswerFlow.name);

  constructor(
    private readonly registry: AnswerRegistry,
    private readonly settings: AnswersSettings,
    private readonly answers: AnswersRepo,
    private readonly knowledge: KnowledgeRepo,
    private readonly audit: AuditService,
  ) {}

  async run(run: AnswerRun): Promise<CrmAnswerReply> {
    const own = handOverReason(run.turns);
    if (own) return this.record(run, { state: 'handed_over', reason: own, ...none });
    const offered = await this.knowledge.find(questionOf(run.turns), TEXTS_OFFERED);
    if (offered.length === 0) {
      return this.record(run, { state: 'handed_over', reason: 'no_knowledge', ...none });
    }
    return this.record(run, await this.ask(run, offered));
  }

  private async ask(run: AnswerRun, offered: AnswerKnowledge[]): Promise<AnswerOutcome> {
    const { crm_answers_tone: tone } = await this.settings.read();
    const port = await this.registry.port();
    const result = await port.ask({
      instructions: answerInstructions(tone),
      knowledge: offered,
      turns: run.turns,
      maxTokens: MAX_TOKENS,
      signal: AbortSignal.timeout(DEADLINE_MS),
    });
    if (result.kind !== 'failed') return answerOutcome(result, offered);
    this.log.warn(`answers provider failed: ${result.failure}`);
    throw failureError(result.failure);
  }

  private async record(run: AnswerRun, o: AnswerOutcome): Promise<CrmAnswerReply> {
    const shown = o.state === 'shown' ? o : null;
    const row = await this.answers.add({
      mode: run.mode,
      conversationId: run.conversationId,
      forMessageId: run.forMessageId,
      askedBy: run.user.id,
      requestId: run.requestId,
      state: o.state,
      text: shown?.text ?? null,
      sources: shown?.sources.map((k) => k.id) ?? [],
      reason: o.state === 'handed_over' ? o.reason : null,
      tokensIn: o.tokensIn,
      tokensOut: o.tokensOut,
    });
    await this.audit.record({
      actorId: run.user.id,
      entity: 'crm_ai_answers',
      entityId: row.id,
      action: `answer_${run.mode}`,
      after: { conversation_id: run.conversationId, state: o.state, reason: row.reason },
    });
    return replyOf(row, shown?.sources ?? []);
  }
}
