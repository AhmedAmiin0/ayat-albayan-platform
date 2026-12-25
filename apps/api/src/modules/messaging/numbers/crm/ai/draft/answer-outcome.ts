import { type CrmAnswerHandOverReason, crmAnswerHandOverReasonSchema } from '@ab/shared';
import type { AnswerKnowledge, AnswerResult } from '@/modules/messaging/numbers/crm/ai/answer';
import { offeredSources, unbackedClaim } from '@/modules/messaging/numbers/crm/ai/draft/checks';
import type { AnswerOutcome } from './draft.types';

type Read = Exclude<AnswerResult, { kind: 'failed' }>;

const over = (reason: CrmAnswerHandOverReason, r: Read): AnswerOutcome => ({
  state: 'handed_over',
  reason,
  tokensIn: r.tokensIn,
  tokensOut: r.tokensOut,
});

const fromAnswer = (
  r: Extract<Read, { kind: 'answered' }>,
  offered: readonly AnswerKnowledge[],
) => {
  const used = offeredSources(r.sourceIds, offered);
  const text = r.text.trim();
  if (used.length === 0 || text === '') return over('no_knowledge', r);
  if (
    unbackedClaim(
      text,
      used.map((k) => k.body),
    )
  )
    return over('unchecked_claim', r);
  const shown: AnswerOutcome = {
    state: 'shown',
    text,
    sources: used,
    tokensIn: r.tokensIn,
    tokensOut: r.tokensOut,
  };
  return shown;
};

/** A reason word outside our list means the provider found nothing to say. */
const reasonOf = (word: string): CrmAnswerHandOverReason =>
  crmAnswerHandOverReasonSchema.safeParse(word).data ?? 'no_knowledge';

/**
 * What a provider's answer becomes: a draft only with an offered source and no unbacked claim;
 * otherwise a hand-over with its reason and no text.
 */
export function answerOutcome(r: Read, offered: readonly AnswerKnowledge[]): AnswerOutcome {
  const BY_KIND: Record<Read['kind'], () => AnswerOutcome> = {
    answered: () => (r.kind === 'answered' ? fromAnswer(r, offered) : over('no_knowledge', r)),
    handed_over: () => over(r.kind === 'handed_over' ? reasonOf(r.reason) : 'no_knowledge', r),
    no_answer: () => over('no_knowledge', r),
    refused: () => over('provider_declined', r),
  };
  return BY_KIND[r.kind]();
}
