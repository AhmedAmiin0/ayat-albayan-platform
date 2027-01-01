import type { Told } from './money-runs.types';
import type { MoneyServer } from './money-server.types';

const broken = (rule: string): never => {
  throw new Error(rule);
};

export interface Rules {
  /** An answer came while a form was open: every open form follows what is on its way. */
  heard: (said: readonly Told[]) => void;
  told: (told: Told) => void;
  /** At the end of a run. */
  done: () => void;
}

/** What must hold in every run; a broken rule throws and says which one. */
export function rulesOf(server: MoneyServer): Rules {
  const toldIds: string[] = [];
  const last = () => server.lastAnswer() ?? broken('a form told of an answer that never came');
  const check: Record<Told['said'], () => void> = {
    recorded: () => {
      const { sent } = last();
      if (server.bookings().get(sent.id)?.amount !== sent.amount)
        broken('recorded is said of a payment that does not stand as it was sent');
    },
    earlier: () => {
      const { sent, answer } = last();
      if (!answer.replayed && sent.form === server.now.form)
        broken('an earlier payment is named though this very press booked it');
    },
  };
  return {
    heard: (said) => {
      if (said.length !== 1) broken(`an open form told an answer ${said.length} times`);
    },
    told: ({ said, id }) => {
      check[said]();
      if (id === undefined) return;
      if (toldIds.includes(id)) broken('one booking is told twice');
      toldIds.push(id);
    },
    done: () => {
      const wishes = [...server.bookings().values()].map(({ wish }) => wish);
      if (new Set(wishes).size < wishes.length) broken('one wish is booked twice');
    },
  };
}
