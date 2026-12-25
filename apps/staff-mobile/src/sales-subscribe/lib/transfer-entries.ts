import { draftFor } from './transfer-form';
import type { DraftChange, TransferEntry } from './transfer-entries.types';

type Start = Pick<TransferEntry, 'sub' | 'clientRequestId'>;

/** One more change of what is entered for a package; an id that is already in use stays. */
export function changedEntry(
  at: TransferEntry | undefined,
  start: Start,
  change: DraftChange,
): TransferEntry {
  return {
    sub: start.sub,
    draft: change(at?.draft ?? draftFor(start.sub)),
    clientRequestId: at?.clientRequestId ?? start.clientRequestId,
  };
}

/**
 * After a booked transfer nothing is entered any more, and the next one is a new request: with the
 * old id the server would only answer the first transfer again.
 */
export function bookedEntry(
  at: TransferEntry | undefined,
  clientRequestId: string,
): TransferEntry | undefined {
  return at && { ...at, draft: null, clientRequestId };
}
