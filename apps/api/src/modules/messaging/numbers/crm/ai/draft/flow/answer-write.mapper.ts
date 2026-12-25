import type { AnswerWrite } from '@/modules/messaging/numbers/crm/ai/store';
import type { AnswerOutcome, AnswerRun } from './flow.types';

/** The row of one outcome: a draft keeps its text and sources, a hand-over only its reason. */
export function answerWriteOf(run: AnswerRun, o: AnswerOutcome): AnswerWrite {
  const kept =
    o.state === 'shown'
      ? { text: o.text, sources: o.sources.map((k) => k.id), reason: null }
      : { text: null, sources: [], reason: o.reason };
  return {
    mode: run.mode,
    conversationId: run.conversationId,
    forMessageId: run.forMessageId,
    askedBy: run.user.id,
    requestId: run.requestId,
    state: o.state,
    ...kept,
    tokensIn: o.tokensIn,
    tokensOut: o.tokensOut,
  };
}
