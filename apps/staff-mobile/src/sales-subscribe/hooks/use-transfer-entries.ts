import { useState } from 'react';
import { requestId } from '@/core/lib/http/request-id';
import { bookedEntry, changedEntry, leftEntry } from '@/sales-subscribe/lib/transfer-entries';
import type {
  BookedAnswer,
  DraftChange,
  TransferEntries,
  TransferEntry,
} from '@/sales-subscribe/lib/transfer-entries.types';

type NextEntry = (at: TransferEntry | undefined) => TransferEntry | undefined;

/** What is entered for each package, kept while another one is on the screen. */
export function useTransferEntries() {
  const [entries, setEntries] = useState<TransferEntries>({});
  const put = (id: string, next: NextEntry) =>
    setEntries((all) => ({ ...all, [id]: next(all[id]) }));
  return {
    all: entries,
    of: (id: string | undefined) => (id === undefined ? undefined : entries[id]),
    change: (start: Pick<TransferEntry, 'sub' | 'clientRequestId'>, change: DraftChange) =>
      put(start.sub.id, (at) => changedEntry(at, start, change)),
    booked: (id: string, answer: Omit<BookedAnswer, 'nextId'>) => {
      const nextId = requestId();
      put(id, (at) => bookedEntry(at, { ...answer, nextId }));
    },
    left: (id: string, listReadAt: number) => put(id, (at) => leftEntry(at, listReadAt)),
    drop: (id: string) => put(id, () => undefined),
  };
}
