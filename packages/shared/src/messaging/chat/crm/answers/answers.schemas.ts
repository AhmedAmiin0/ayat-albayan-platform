import { clientRequestId, id } from '@ab/core';
import { z } from 'zod';

/** Why a person should reply instead of a draft (docs/77 §8: «the handoff»). */
export const CRM_ANSWER_HAND_OVER_REASONS = [
  'asks_for_person',
  'payment',
  'cancel',
  'complaint',
  'child_welfare',
  'no_knowledge',
  'provider_declined',
  'unchecked_claim',
] as const;
export const crmAnswerHandOverReasonSchema = z.enum(CRM_ANSWER_HAND_OVER_REASONS);
export type CrmAnswerHandOverReason = z.infer<typeof crmAnswerHandOverReasonSchema>;

/** POST /crm/answers/draft: the same request id answers the same reply, without a second call. */
export const crmAnswerDraftBodySchema = z.object({
  conversation_id: id(),
  request_id: clientRequestId,
});
export type CrmAnswerDraftBody = z.infer<typeof crmAnswerDraftBodySchema>;

export const CRM_ANSWER_QUESTION_MAX = 1000;

/** POST /crm/answers/try: a question on the knowledge texts only, no chat. */
export const crmAnswerTryBodySchema = z.object({
  question: z.string().trim().min(1).max(CRM_ANSWER_QUESTION_MAX),
});
export type CrmAnswerTryBody = z.infer<typeof crmAnswerTryBodySchema>;

export const crmAnswerSourceSchema = z.object({ id: id(), title: z.string() });
export type CrmAnswerSource = z.infer<typeof crmAnswerSourceSchema>;

/** A draft the person reads, changes and sends themself, or a hand-over with no text at all. */
export const crmAnswerReplySchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('draft'),
    id: id(),
    text: z.string(),
    sources: z.array(crmAnswerSourceSchema),
  }),
  z.object({ kind: z.literal('hand_over'), id: id(), reason: crmAnswerHandOverReasonSchema }),
]);
export type CrmAnswerReply = z.infer<typeof crmAnswerReplySchema>;

/** What became of a draft, told by the person who asked for it. */
export const CRM_ANSWER_OUTCOMES = ['sent', 'changed', 'refused'] as const;
export const crmAnswerStateBodySchema = z.object({ state: z.enum(CRM_ANSWER_OUTCOMES) });
export type CrmAnswerStateBody = z.infer<typeof crmAnswerStateBodySchema>;

export const crmAnswerIdParamsSchema = z.object({ id: id() });

/** GET /crm/answers/use: one month (YYYY-MM) in UTC; none = the server's current month. */
export const crmAnswerUseQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
});
export type CrmAnswerUseQuery = z.infer<typeof crmAnswerUseQuerySchema>;

/** Counts only: no name, no text. */
export const crmAnswerUseSchema = z.object({
  month: z.string(),
  drafts: z.number().int(),
  sent: z.number().int(),
  changed: z.number().int(),
  refused: z.number().int(),
  handed_over: z.number().int(),
  tokens_in: z.number().int(),
  tokens_out: z.number().int(),
});
export type CrmAnswerUse = z.infer<typeof crmAnswerUseSchema>;
