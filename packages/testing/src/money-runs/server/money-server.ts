import type { Answer, Sent } from '../money-runs.types';
import type { MoneyServer } from './money-server.types';
import { paidSums } from './sums';
import { requestWires } from './wires';

/** Books an id once and says whether an earlier send did, as the API does. */
export function moneyServer(): MoneyServer {
  const booked = new Map<string, Sent>();
  const now = { wish: 0, form: 0 };
  const answers: { sent: Sent; answer: Answer }[] = [];
  const sums = paidSums(() => [...booked.values()].reduce((sum, { amount }) => sum + amount, 0));
  const wires = requestWires({
    now,
    arrive: (sent) => {
      const replayed = booked.has(sent.id);
      const booking = booked.get(sent.id) ?? sent;
      booked.set(sent.id, booking);
      return { amount: booking.amount, replayed };
    },
    answered: (sent, answer) => void answers.push({ sent, answer }),
    over: sums.readAgain,
  });
  const { paid, isFresh, read } = sums;
  return {
    ...wires,
    line: { send: wires.send, paid, isFresh, read },
    sums,
    now,
    bookings: () => booked,
    lastAnswer: () => answers.at(-1),
  };
}
