import { bookedOtherwise, sentOtherwise } from '@ab/client-core';
import type { SalesPaymentRecorded } from '@ab/shared';
import type { SentTransfer } from './transfer-entries.types';

type Press = Pick<SentTransfer, 'screen' | 'paidAt'>;

const isKnownTry = (tries: readonly SentTransfer[], { screen }: Press): boolean =>
  tries.some((sent) => screen !== undefined && sent.screen === screen);

/**
 * The press may mean a second transfer: its screen sent no try with the id, or a try was for
 * another day. An equal paid sum is no proof that the screen knew, as a refund made elsewhere sets
 * the sum back. The doubt goes on with the id.
 */
export const mayBeSecond = (tries: readonly SentTransfer[], press: Press): boolean =>
  tries.some(({ inDoubt }) => inDoubt) ||
  sentOtherwise(press, tries) ||
  (tries.length > 0 && !isKnownTry(tries, press));

/**
 * The answer is of an earlier try and not of this press, whose amount is then not booked beside
 * it. The server says whether another send booked it; an older one leaves only the amounts.
 */
export function isEarlierTry(booked: SalesPaymentRecorded, sent: SentTransfer): boolean {
  if (booked.replayed === false) return false;
  const secondOne = booked.replayed === true && sent.inDoubt === true;
  return secondOne || bookedOtherwise(sent, booked);
}
