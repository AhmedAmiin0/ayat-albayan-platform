import { requestIdFor } from '@ab/client-core';
import type { SalesFamilyView } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { requestId } from '@/core/lib/http/request-id';
import { familyReadSince, openPackages } from '@/sales-subscribe/lib/family';
import {
  answeredElsewhere,
  bookedEntry,
  bookedMeanwhile,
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

interface ChatFamily {
  phone: string;
  data: SalesFamilyView | undefined;
  dataUpdatedAt: number;
}

/** The saves of this chat, and what the family's other chat sent for the same children. */
function useFamilySaves({ phone, data }: ChatFamily) {
  const listed = data?.students.map(({ id }) => id) ?? [];
  return useTransferSaves().filter(
    ({ variables }) =>
      variables && (variables.phone === phone || listed.includes(variables.entry.sub.student.id)),
  );
}

/** What was sent for the family, without what was over before this screen opened. */
function useSent(family: ChatFamily) {
  const client = useQueryClient();
  const saves = useFamilySaves(family);
  const open = () => ({
    openedWith: family.dataUpdatedAt,
    over: [
      ...answeredElsewhere(saves, family.phone),
      ...countedIds(saves, familyReadSince(client, family.phone) ? openPackages(family.data) : []),
    ],
  });
  const [{ openedWith, over }, setOpened] = useState(open);
  // A chat opened for the first time has no list yet: it opens with the first one that comes.
  if (openedWith === 0 && family.dataUpdatedAt > 0) setOpened(open());
  return {
    saves: saves.filter((save) => !over.includes(save.variables?.entry.clientRequestId ?? '')),
    openedWith,
  };
}

/** What is entered for each package, kept while another one is on the screen. */
export function useTransferEntries(family: ChatFamily) {
  const [firstId] = useState(() => requestIdFor(requestId));
  const [mine, setMine] = useState<TransferEntries>({});
  const sent = useSent(family);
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
    meanwhile: (at: TransferEntry | undefined) => bookedMeanwhile(at, sent.saves),
    /** The id of the package's transfer until that is booked. */
    idOf: (id: string) => entries[id]?.clientRequestId ?? firstId(id),
    /** Only of the transfer it was made for: another id means that one is booked since. */
    change: (start: Pick<TransferEntry, 'sub' | 'clientRequestId'>, change: DraftChange) =>
      put(start.sub.id, (at) =>
        at && at.clientRequestId !== start.clientRequestId
          ? at
          : changedEntry(at, { ...start, begunOn: family.dataUpdatedAt }, change),
      ),
    booked: (id: string, answer: BookedAnswer) => put(id, (at) => bookedEntry(at, answer)),
    left: (id: string, readAt: number) => put(id, (at) => leftEntry(at, readAt)),
    drop: (id: string) => put(id, () => undefined),
  };
}
