import { type MutationState, useMutationState } from '@tanstack/react-query';
import { useState } from 'react';
import type { BookedAnswer, SentTransfer } from '@/sales-subscribe/lib/transfer-entries';

export const TRANSFER_SAVES = ['sales', 'payments', 'create'];

export type TransferState = MutationState<BookedAnswer, Error, SentTransfer>;

const isSame = (one: TransferState, other: TransferState): boolean =>
  one.submittedAt === other.submittedAt &&
  one.variables?.entry.clientRequestId === other.variables?.entry.clientRequestId;

/**
 * Every save the app still knows, the latest last, whichever screen and chat sent it. An open
 * screen holds the ones it has seen: the app forgets a save after an hour, and the next press
 * would send a lost transfer under an id of its own.
 */
export function useTransferSaves(): TransferState[] {
  const known = useMutationState<TransferState>({ filters: { mutationKey: TRANSFER_SAVES } });
  const [held, setHeld] = useState(known);
  const forgotten = held.filter((save) => !known.some((other) => isSame(save, other)));
  const all = [...forgotten, ...known];
  if (all.length !== held.length || all.some((save, i) => save !== held[i])) setHeld(all);
  return all;
}
