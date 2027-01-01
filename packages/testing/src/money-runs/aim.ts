import type { MoneyServer } from './money-server.types';

const FIRST_AMOUNT = 40;

export interface Aim {
  amount: () => number;
  /** Another payment is wanted from here on. */
  another: () => void;
  change: (amount: number) => void;
  /** A payment was answered while no form was open, or the app forgot one that was lost. */
  missedSome: () => void;
  /** Such a payment no form can tell of: the paid sum does, once it is read. */
  seesTheSum: () => void;
}

/** What the person wants: one payment of an amount, until it is done with or changed. */
export function aimedAt(server: MoneyServer): Aim {
  const aim = { amount: FIRST_AMOUNT, missed: false };
  const another = (): void => {
    server.now.wish += 1;
  };
  return {
    another,
    amount: () => aim.amount,
    change: (amount) => {
      if (amount !== aim.amount) another();
      aim.amount = amount;
    },
    missedSome: () => {
      aim.missed = true;
    },
    seesTheSum: () => {
      if (!aim.missed || !server.line.isFresh()) return;
      aim.missed = false;
      another();
    },
  };
}
