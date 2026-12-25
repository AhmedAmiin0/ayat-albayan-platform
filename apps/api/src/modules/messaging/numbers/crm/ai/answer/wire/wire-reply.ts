import { z } from 'zod';
import type { AnswerResult, AnswerTokens } from '../answer.types';
import { WIRE_KINDS, WIRE_REASONS } from './wire-request';

const messageSchema = z.object({
  stop_reason: z.string().nullable(),
  content: z.array(z.looseObject({ type: z.string(), text: z.string().optional() })),
  usage: z.looseObject({
    input_tokens: z.number().int(),
    output_tokens: z.number().int(),
    cache_creation_input_tokens: z.number().int().nullish(),
    cache_read_input_tokens: z.number().int().nullish(),
  }),
});
type Message = z.infer<typeof messageSchema>;

const answerSchema = z.object({
  kind: z.enum(WIRE_KINDS),
  text: z.string().max(4000),
  source_ids: z.array(z.string()).max(10),
  reason: z.enum(WIRE_REASONS),
});
type WireAnswer = z.infer<typeof answerSchema>;

const BAD: AnswerResult = { kind: 'failed', failure: 'bad_answer' };

const tokensOf = ({ usage }: Message): AnswerTokens => ({
  tokensIn:
    usage.input_tokens +
    (usage.cache_creation_input_tokens ?? 0) +
    (usage.cache_read_input_tokens ?? 0),
  tokensOut: usage.output_tokens,
});

const parseJson = (text: string): unknown => {
  try {
    const value: unknown = JSON.parse(text);
    return value;
  } catch {
    return null;
  }
};

const BY_KIND: Record<WireAnswer['kind'], (a: WireAnswer, t: AnswerTokens) => AnswerResult> = {
  answer: (a, t) => ({ kind: 'answered', text: a.text, sourceIds: a.source_ids, ...t }),
  no_answer: (_a, t) => ({ kind: 'no_answer', ...t }),
  hand_over: (a, t) => ({ kind: 'handed_over', reason: a.reason, ...t }),
};

const readAnswer = (message: Message): AnswerResult => {
  const text = message.content.map((b) => (b.type === 'text' ? (b.text ?? '') : '')).join('');
  const answer = answerSchema.safeParse(parseJson(text));
  return answer.success ? BY_KIND[answer.data.kind](answer.data, tokensOf(message)) : BAD;
};

/** stop_reason first: only a finished turn is read; a refusal is never read as text. */
const BY_STOP: Partial<Record<string, (m: Message) => AnswerResult>> = {
  end_turn: readAnswer,
  refusal: (m) => ({ kind: 'refused', ...tokensOf(m) }),
};

export function wireReply(raw: unknown): AnswerResult {
  const message = messageSchema.safeParse(raw);
  if (!message.success) return BAD;
  const read = BY_STOP[message.data.stop_reason ?? ''];
  return read ? read(message.data) : BAD;
}
