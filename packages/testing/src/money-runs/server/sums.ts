import { noAnswer } from './no-answer';
import type { Sums } from './money-server.types';

/** The app reads the sum after every save, unless nothing can be read. */
export function paidSums(booked: () => number): Sums {
  const at = { colleagues: 0, read: 0, fresh: true, readable: true };
  const now = (): number => at.colleagues + booked();
  return {
    paid: () => at.read,
    isFresh: () => at.fresh,
    read: () => (at.readable ? Promise.resolve(now()) : Promise.reject(noAnswer())),
    readAgain: () => {
      at.fresh = at.readable;
      if (at.readable) at.read = now();
    },
    readable: (can) => {
      at.readable = can;
    },
    colleaguePays: (amount) => {
      at.colleagues += amount;
    },
  };
}
