import type { MockCall } from '@ab/testing/mock-call';
import { ApiError } from '@ab/web-kit';
import { z } from 'zod';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import type { MoneyForm, SaveFate, SentBody } from './money-forms.types';

const sentBody = z.looseObject({ clientRequestId: z.uuid() });

const lost = (): never => {
  throw new TypeError('no answer');
};
const refused = (): never => {
  throw new ApiError(409, { code: 'refused_in_this_test' });
};

/** The API of one form: it books an id once and answers a known one with its first booking. */
export function moneyServer(api: MockCall, form: MoneyForm) {
  const line = { up: true };
  const booked = new Map<string, SentBody>();
  const sent: string[] = [];
  const held: { answer: () => void; lose: () => void }[] = [];
  let fate: SaveFate = 'answered';

  const book = (body: SentBody): unknown => {
    const first = booked.get(body.clientRequestId);
    booked.set(body.clientRequestId, first ?? body);
    return form.view(first ?? body, first !== undefined);
  };
  const fates: Record<SaveFate, (body: SentBody) => unknown> = {
    answered: book,
    lost: (body) => [book(body), lost()],
    refused,
    held: (body) => {
      const answer = book(body);
      return new Promise((resolve, reject) => {
        const lose = () => reject(new TypeError('no answer'));
        held.push({ answer: () => resolve(answer), lose });
      });
    },
  };
  const receive = (raw: unknown): unknown => {
    const body = sentBody.parse(raw);
    sent.push(body.clientRequestId);
    return fates[fate](body);
  };
  api.reset();
  api.onRead(({ path }) => (line.up ? form.read(path) : lost()));
  api.onWrite(({ path, body }) => (path === form.post ? receive(body) : WEEKLY.price_source));
  return {
    line,
    /** What the next saves come to. */
    next: (then: SaveFate) => {
      fate = then;
    },
    held,
    /** The id of each save that reached the server. */
    sent: () => sent,
    booked: () => [...booked.values()],
  };
}
