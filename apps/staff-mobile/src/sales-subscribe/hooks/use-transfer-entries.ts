import { useState } from 'react';
import { requestId } from '@/core/lib/http/request-id';
import { bookedEntry, changedEntry } from '@/sales-subscribe/lib/transfer-entries';
import type {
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
    of: (id: string | undefined) => (id === undefined ? undefined : entries[id]),
    change: (start: Pick<TransferEntry, 'sub' | 'clientRequestId'>, change: DraftChange) =>
      put(start.sub.id, (at) => changedEntry(at, start, change)),
    booked: (id: string) => {
      const clientRequestId = requestId();
      put(id, (at) => bookedEntry(at, clientRequestId));
    },
    drop: (id: string) => put(id, () => undefined),
  };
}
