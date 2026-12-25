import { requestIdFor } from '@ab/client-core';
import { useState } from 'react';
import { requestId } from '@/core/lib/http/request-id';
import {
  bookedEntry,
  changedEntry,
  leftEntry,
  withSent,
} from '@/sales-subscribe/lib/transfer-entries';
import type {
  BookedAnswer,
  DraftChange,
  TransferEntries,
  TransferEntry,
} from '@/sales-subscribe/lib/transfer-entries.types';
import { useTransferSaves } from './use-sales-payment';

type NextEntry = (at: TransferEntry | undefined) => TransferEntry | undefined;

/** What is entered for each package, kept while another one is on the screen. */
export function useTransferEntries(phone: string, listReadAt: number) {
  const [firstId] = useState(() => requestIdFor(requestId));
  const [openedWith] = useState(listReadAt);
  const [mine, setMine] = useState<TransferEntries>({});
  const sent = { saves: useTransferSaves(phone), openedWith };
  const entries = withSent(mine, sent);
  const put = (id: string, next: NextEntry) =>
    setMine((all) => {
      const at = withSent(all, sent)[id];
      const to = next(at);
      // Storing an unchanged entry would hide what another screen of the chat sends for it later.
      return to === at ? all : { ...all, [id]: to };
    });
  return {
    all: entries,
    of: (id: string | undefined) => (id === undefined ? undefined : entries[id]),
    /** The id of the package's transfer until that is booked. */
    idOf: (id: string) => entries[id]?.clientRequestId ?? firstId(id),
    /** Only of the transfer it was made for: another id means that one is booked since. */
    change: (start: Pick<TransferEntry, 'sub' | 'clientRequestId'>, change: DraftChange) =>
      put(start.sub.id, (at) =>
        at && at.clientRequestId !== start.clientRequestId ? at : changedEntry(at, start, change),
      ),
    booked: (id: string, answer: BookedAnswer) => put(id, (at) => bookedEntry(at, answer)),
    left: (id: string, readAt: number) => put(id, (at) => leftEntry(at, readAt)),
    drop: (id: string) => put(id, () => undefined),
  };
}
