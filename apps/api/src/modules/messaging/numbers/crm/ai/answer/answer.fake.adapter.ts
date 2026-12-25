import type { AnswerPort } from './answer.port';
import type { AnswerAsk, AnswerResult } from './answer.types';

/** Tests and the stub run: never leaves the server; answers `next`, else the first text. */
export class FakeAnswerAdapter implements AnswerPort {
  readonly calls: AnswerAsk[] = [];
  next: AnswerResult | null = null;

  ask(input: AnswerAsk): Promise<AnswerResult> {
    this.calls.push(input);
    const first = input.knowledge[0];
    const answer: AnswerResult = first
      ? { kind: 'answered', text: first.body, sourceIds: [first.id], tokensIn: 10, tokensOut: 5 }
      : { kind: 'no_answer', tokensIn: 10, tokensOut: 1 };
    return Promise.resolve(this.next ?? answer);
  }
}
