import { CRM_ANSWER_HAND_OVER_REASONS } from '@ab/shared';
import type {
  AnswerAsk,
  AnswerKnowledge,
  AnswerTurn,
} from '@/modules/messaging/numbers/crm/ai/answer/answer.types';

export const WIRE_KINDS = ['answer', 'no_answer', 'hand_over'] as const;
export const WIRE_REASONS = ['none', ...CRM_ANSWER_HAND_OVER_REASONS] as const;

/** The small output schema: the provider's answer is still parsed with zod (wire-reply). */
const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'text', 'source_ids', 'reason'],
  properties: {
    kind: { type: 'string', enum: WIRE_KINDS },
    text: { type: 'string' },
    source_ids: { type: 'array', items: { type: 'string' } },
    reason: { type: 'string', enum: WIRE_REASONS },
  },
};

/** A client could type a closing tag to step out of the chat block; brackets lose that power. */
const inert = (text: string): string => text.replaceAll('<', '‹').replaceAll('>', '›');

const knowledgeBlock = (texts: readonly AnswerKnowledge[]): string =>
  [
    '<knowledge>',
    ...texts.map((k) => `<text id="${k.id}" title="${inert(k.title)}">\n${inert(k.body)}\n</text>`),
    '</knowledge>',
  ].join('\n');

const chatBlock = (turns: readonly AnswerTurn[]): string =>
  [
    '<conversation>',
    ...turns.map((t) => `<message from="${t.from}">${inert(t.text)}</message>`),
    '</conversation>',
  ].join('\n');

/**
 * The fixed rules first in `system`, then the texts of this request; the chat is the one user
 * message. No temperature and no thinking parameter: the model decides, at low effort.
 */
export const wireRequest = (input: AnswerAsk, model: string) => ({
  model,
  max_tokens: input.maxTokens,
  betas: ['server-side-fallback-2026-07-01'],
  fallbacks: 'default' as const,
  system: [
    { type: 'text' as const, text: input.instructions },
    { type: 'text' as const, text: knowledgeBlock(input.knowledge) },
  ],
  messages: [{ role: 'user' as const, content: chatBlock(input.turns) }],
  output_config: {
    effort: 'low' as const,
    format: { type: 'json_schema' as const, schema: OUTPUT_SCHEMA },
  },
});
