import type { MockCall } from '@ab/testing/mock-call';
import { act } from '@testing-library/react-native';
import { z } from 'zod';

const sentBody = z.object({ clientRequestId: z.string(), amount: z.number() });

interface ServerOptions {
  /** What a read says while this much is booked. */
  read: (booked: number, path: string) => unknown;
  /** The answer to a payment; `replayed`: its id was booked before. */
  answer: (amount: number, replayed: boolean) => unknown;
}

/**
 * Books each id once, whatever is sent with it later, as the server does. Every answer stays on
 * its way until the test hands it over, loses it or refuses the payment.
 */
export function bookingServer(mockApi: MockCall, { read, answer }: ServerOptions) {
  const bookings = new Map<string, number>();
  const wires: { id: string; replayed: boolean; wire: PromiseWithResolvers<unknown> }[] = [];
  const sum = () => [...bookings.values()].reduce((total, amount) => total + amount, 0);
  mockApi.onRead(({ path }) => read(sum(), path));
  mockApi.onWrite(({ body }) => {
    const { clientRequestId: id, amount } = sentBody.parse(body);
    const wire = Promise.withResolvers<unknown>();
    wires.push({ id, replayed: bookings.has(id), wire });
    bookings.set(id, bookings.get(id) ?? amount);
    return wire.promise;
  });
  const last = () => wires.at(-1);
  /**
   * What came of a payment reaches the screen on a timer of its own, which is over once a second
   * one has passed: the next touch is made on that.
   */
  const shown = (happens: () => void) =>
    act(async () => {
      happens();
      for (let i = 0; i < 2; i += 1) await new Promise((drawn) => setTimeout(drawn, 0));
    });
  const lost = new TypeError('Network request failed');
  return {
    bookings: () => [...bookings.values()],
    ids: () => wires.map(({ id }) => id),
    /** The last payment sent. */
    answers: () =>
      shown(() => {
        const { id = '', replayed = false, wire } = last() ?? {};
        wire?.resolve(answer(bookings.get(id) ?? 0, replayed));
      }),
    /** It is booked, but nobody hears of it. */
    loses: () => shown(() => last()?.wire.reject(lost)),
    /** It is not booked, and the answer says why. */
    refuses: (why: Error) =>
      shown(() => {
        bookings.delete(last()?.id ?? '');
        last()?.wire.reject(why);
      }),
    /** No read gets through until `readsAgain`. */
    readsFail: (why: Error = lost) => mockApi.onRead(() => Promise.reject(why)),
    /**
     * Every read stays on its way until the returned function lets them all through. With `booked`
     * they were begun when that much was booked, and say so.
     */
    readsWait: (booked?: number) => {
      const gate = Promise.withResolvers<undefined>();
      mockApi.onRead(async ({ path }) => gate.promise.then(() => read(booked ?? sum(), path)));
      return () => act(async () => gate.resolve(undefined));
    },
    readsAgain: () => mockApi.onRead(({ path }) => read(sum(), path)),
    /** The reads answer, but from before what was booked since. */
    readsSay: (booked: number) => mockApi.onRead(({ path }) => read(booked, path)),
  };
}
