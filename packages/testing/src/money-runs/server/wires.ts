import type { Answer, Sent } from '../money-runs.types';
import type { Presser, Wires } from './money-server.types';
import { noAnswer } from './no-answer';

interface Wire {
  sent: Sent;
  answer: (answer: Answer) => void;
  lose: (why: Error) => void;
}

interface Ends {
  now: Presser;
  /** The request is at the server. */
  arrive: (sent: Sent) => Answer;
  answered: (sent: Sent, answer: Answer) => void;
  /** After each request that ended, whatever came of it. */
  over: () => void;
}

/** Each request waits for its fate, the oldest first. */
export function requestWires({ now, arrive, answered, over }: Ends): Wires {
  const wires: Wire[] = [];
  const late: Sent[] = [];
  const next = (ends: (wire: Wire) => void) => (): Sent | undefined => {
    const wire = wires.shift();
    if (!wire) return undefined;
    ends(wire);
    over();
    return wire.sent;
  };
  return {
    send: (id, amount) =>
      new Promise((answer, lose) => {
        wires.push({ sent: { id, amount, ...now }, answer, lose });
      }),
    waiting: () => wires.length,
    answer: next(({ sent, answer }) => {
      const said = arrive(sent);
      answered(sent, said);
      answer(said);
    }),
    loseAnswer: next(({ sent, lose }) => {
      arrive(sent);
      lose(noAnswer());
    }),
    dropRequest: next(({ lose }) => lose(noAnswer())),
    delayRequest: next(({ sent, lose }) => {
      late.push(sent);
      lose(noAnswer());
    }),
    lateOnesArrive: () => late.splice(0).forEach(arrive),
    dropAll: () => {
      late.length = 0;
      wires.splice(0).forEach(({ lose }) => lose(noAnswer()));
    },
  };
}
