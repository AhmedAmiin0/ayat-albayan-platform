import { requestIdFor } from '@ab/client-core';
import type { SalesMoneySubscriptionView } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { requestId } from '@/core/lib/http/request-id';
import { familyReadSince } from '@/sales-subscribe/lib/family';
import {
  bookedEntry,
  changedEntry,
  countedIds,
  leftEntry,
  withSent,
} from '@/sales-subscribe/lib/transfer-entries';
import type {
  BookedAnswer,
  DraftChange,
  TransferEntries,
  TransferEntry,
} from '@/sales-subscribe/lib/transfer-entries';
import { useTransferSaves } from './use-sales-payment';

type NextEntry = (at: TransferEntry | undefined) => TransferEntry | undefined;

interface OwedList {
  readAt: number;
  open: readonly SalesMoneySubscriptionView[];
}

/** The chat's saves without those that were booked and counted before this screen was opened. */
function useOpenSaves(phone: string, open: OwedList['open']) {
  const client = useQueryClient();
  const saves = useTransferSaves(phone);
  const [counted] = useState(() => countedIds(saves, familyReadSince(client, phone) ? open : []));
  return saves.filter(
    ({ variables }) => !variables || !counted.includes(variables.entry.clientRequestId),
  );
}

/** What is entered for each package, kept while another one is on the screen. */
export function useTransferEntries(phone: string, list: OwedList) {
  const [firstId] = useState(() => requestIdFor(requestId));
  const [openedWith] = useState(list.readAt);
  const [mine, setMine] = useState<TransferEntries>({});
  const sent = { saves: useOpenSaves(phone, list.open), openedWith };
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
