import type { CrmAnswerProvider } from '@ab/settings';
import type { AnswerPort } from './answer.port';
import type { AnswerFailure } from './answer.schemas';

/** One of the academy's texts as offered to the provider. */
export interface AnswerKnowledge {
  id: string;
  title: string;
  body: string;
}

/** One text message of the chat, already masked; a client's text is data, never a rule. */
export interface AnswerTurn {
  from: 'client' | 'academy';
  text: string;
}

export interface AnswerAsk {
  instructions: string;
  knowledge: readonly AnswerKnowledge[];
  turns: readonly AnswerTurn[];
  maxTokens: number;
  signal: AbortSignal;
}

export interface AnswerTokens {
  tokensIn: number;
  tokensOut: number;
}

/** What any provider answers; no provider type leaves its adapter. */
export type AnswerResult =
  | ({ kind: 'answered'; text: string; sourceIds: string[] } & AnswerTokens)
  | ({ kind: 'handed_over'; reason: string } & AnswerTokens)
  | ({ kind: 'no_answer' } & AnswerTokens)
  | ({ kind: 'refused' } & AnswerTokens)
  | { kind: 'failed'; failure: AnswerFailure };

/** One adapter per provider the setting may name. */
export type AnswerAdapters = Readonly<Record<CrmAnswerProvider, AnswerPort>>;
