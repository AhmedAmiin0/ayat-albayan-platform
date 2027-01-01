import { bookedOtherwise, sentOtherwise } from '@ab/client-core';
import type { SalesPaymentRecorded } from '@ab/shared';
import type { SentTransfer } from './transfer-entries.types';

type Press = Pick<SentTransfer, 'screen' | 'entry' | 'paidAt'>;

/** The press repeats a transfer that its screen sent, or that went out on the sum it shows. */
const isKnownTry = (tries: readonly SentTransfer[], { screen, entry }: Press): boolean =>
  tries.some((sent) => screen !== undefined && sent.screen === screen) ||
  tries.slice(0, 1).some((sent) => sent.entry.sub.paid === entry.sub.paid);

/**
 * The press may mean a second transfer: the paid sum had moved by the first press of a screen that
 * knew of no try with the id, or a try was for another day. The doubt goes on with the id.
 */
export const movedBefore = (tries: readonly SentTransfer[], press: Press): boolean =>
  tries.some(({ moved }) => moved) ||
  sentOtherwise(press, tries) ||
  (tries.length > 0 && !isKnownTry(tries, press));

/**
 * The answer is of an earlier try and not of this press, whose amount is then not booked beside
 * it. The server says whether another send booked it; an older one leaves only the amounts.
 */
export function isEarlierTry(booked: SalesPaymentRecorded, sent: SentTransfer): boolean {
  if (booked.replayed === false) return false;
  const secondOne = booked.replayed === true && sent.moved === true;
  return secondOne || bookedOtherwise(sent, booked);
}
