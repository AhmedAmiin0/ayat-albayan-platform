import type { AnswerAsk, AnswerResult } from './answer.types';

/** A provider that writes one draft; it never throws, a failure is a result. */
export interface AnswerPort {
  ask(input: AnswerAsk): Promise<AnswerResult>;
}
