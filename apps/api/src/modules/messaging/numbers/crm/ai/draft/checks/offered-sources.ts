import type { AnswerKnowledge } from '@/modules/messaging/numbers/crm/ai/answer';

/** The cited texts that were offered, once each, in the provider's order; the rest are dropped. */
export const offeredSources = (
  cited: readonly string[],
  offered: readonly AnswerKnowledge[],
): AnswerKnowledge[] => [...new Set(cited)].flatMap((id) => offered.filter((k) => k.id === id));
