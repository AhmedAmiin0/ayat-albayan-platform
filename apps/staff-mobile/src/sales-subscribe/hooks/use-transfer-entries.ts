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
  leftEntry,
  movedIds,
  offeredAnew,
  withSent,
} from '@/sales-subscribe/lib/transfer-entries';
import type {
  BookedAnswer,
  DraftChange,
  TransferEntries,
  TransferEntry,
} from '@/sales-subscribe/lib/transfer-entries';
import { useTransferSaves } from './use-transfer-saves';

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

/**
 * What was sent for the family, without what was over before this screen opened. A transfer that
 * was lost by then and may be counted keeps its id, which only the server can settle; the form
 * offers the rest as the list has it now.
 */
function useSent(family: ChatFamily) {
  const client = useQueryClient();
  const saves = useFamilySaves(family);
  const open = () => ({
    openedWith: family.dataUpdatedAt,
    over: answeredElsewhere(saves, family.phone),
    moved: movedIds(saves, familyReadSince(client, family.phone) ? openPackages(family.data) : []),
  });
  const [{ openedWith, over, moved }, setOpened] = useState(open);
  // A chat opened for the first time has no list yet: it opens with the first one that comes.
  if (openedWith === 0 && family.dataUpdatedAt > 0) setOpened(open());
  const shown = saves
    .filter((save) => !over.includes(save.variables?.entry.clientRequestId ?? ''))
    .map((save) => ({
      ...save,
      variables: save.variables && offeredAnew(save.variables, moved),
    }));
  return { saves: shown, openedWith };
}

/** What is entered for each package, kept while another one is on the screen. */
export function useTransferEntries(family: ChatFamily) {
  const [firstId] = useState(() => requestIdFor(requestId));
  const [screen] = useState(() => Symbol('transfer screen'));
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
    /** Marks what this screen sends. */
    screen,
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
