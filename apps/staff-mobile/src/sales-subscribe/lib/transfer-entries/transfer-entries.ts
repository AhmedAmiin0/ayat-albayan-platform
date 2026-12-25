import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import { draftFor } from '@/sales-subscribe/lib/transfer-form';
import type {
  BookedAnswer,
  Booking,
  DraftChange,
  TransferEntries,
  TransferEntry,
  TransferSave,
} from './transfer-entries.types';

type Start = Pick<TransferEntry, 'sub' | 'clientRequestId'>;

/**
 * One more change of what is entered for a package; an id that is already in use stays. A file that
 * comes after the booking changes nothing: a new entry would offer the rest from before it.
 */
export function changedEntry(
  at: TransferEntry | undefined,
  start: Start,
  change: DraftChange,
): TransferEntry {
  const entry: TransferEntry = at ?? { ...start, draft: null };
  if (entry.booked) return entry;
  return {
    sub: start.sub,
    draft: change(entry.draft ?? draftFor(start.sub)),
    clientRequestId: entry.clientRequestId,
  };
}

/**
 * After a booked transfer nothing is entered any more, and the next one is a new request: with the
 * old id the server would only answer the first transfer again. An id that is no longer the
 * entry's is booked already: its second answer must not touch the next transfer.
 */
export function bookedEntry(
  at: TransferEntry | undefined,
  { clientRequestId, nextId, booking }: BookedAnswer,
): TransferEntry | undefined {
  return at?.clientRequestId === clientRequestId
    ? { ...at, draft: null, clientRequestId: nextId, booked: booking }
    : at;
}

/** A list read after the booking shows what is left. */
const inList = (booked: Booking, listReadAt: number): boolean => listReadAt > booked.listReadAt;

/** Another package is picked: a confirmation shown over a newer list has told all there is. */
export function leftEntry(
  at: TransferEntry | undefined,
  listReadAt: number,
): TransferEntry | undefined {
  if (!at?.booked) return at;
  const told = inList(at.booked, listReadAt);
  return { ...at, booked: told ? undefined : { ...at.booked, seen: true } };
}

const sentOf = (saves: readonly TransferSave[], ended: TransferSave['status']) =>
  saves.flatMap(({ status, variables }) => (status === ended && variables ? variables.entry : []));

type WithId = Pick<TransferEntry, 'clientRequestId'>;

const hasId = (all: readonly WithId[], at: WithId | undefined): boolean =>
  all.some(({ clientRequestId }) => clientRequestId === at?.clientRequestId);

/** The entry with the id of the package's last save without an answer. */
function repeating(
  at: TransferEntry | undefined,
  lost: readonly TransferEntry[],
): TransferEntry | undefined {
  const last = lost.findLast(({ sub }) => sub.id === at?.sub.id);
  return at && last ? { ...at, clientRequestId: last.clientRequestId } : at;
}

/**
 * This screen's entries over what was sent for the family: a save outlives the screen it was made
 * on, and without it the old rest would be offered under a new id. An entry that was never sent
 * takes the id of a save without an answer, which may be booked. A booking that was in the list
 * already when this screen was opened is over.
 */
export function withSent(
  mine: TransferEntries,
  { saves, openedWith }: { saves: readonly TransferSave[]; openedWith: number },
): TransferEntries {
  const answers = saves.flatMap(({ data }) => data ?? []);
  const sent = saves.flatMap(({ variables }) => variables?.entry ?? []);
  const lost = sentOf(saves, 'error').filter((entry) => !hasId(answers, entry));
  const now = (entry: TransferEntry | undefined) => {
    const at = answers.reduce(bookedEntry, hasId(sent, entry) ? entry : repeating(entry, lost));
    return at?.booked && inList(at.booked, openedWith) ? undefined : at;
  };
  const all = { ...Object.fromEntries(sent.map((entry) => [entry.sub.id, entry])), ...mine };
  return Object.fromEntries(Object.entries(all).map(([id, entry]) => [id, now(entry)]));
}

/**
 * The ids without an answer that the list has counted: its paid sum is another than one of their
 * tries was made on. With such an id the family's next transfer would only be answered with the
 * booked one.
 */
export function countedIds(
  saves: readonly TransferSave[],
  list: readonly SalesMoneySubscriptionView[],
): string[] {
  const onTheWay = sentOf(saves, 'pending').map((entry) => entry.clientRequestId);
  const moved = (sub: SalesMoneySubscriptionView) =>
    list.some((now) => now.id === sub.id && now.paid !== sub.paid);
  return sentOf(saves, 'error')
    .filter(({ sub, clientRequestId }) => moved(sub) && !onTheWay.includes(clientRequestId))
    .map((entry) => entry.clientRequestId);
}

const entriesOf = (all: TransferEntries): TransferEntry[] =>
  Object.values(all).flatMap((entry) => entry ?? []);

/**
 * The packages that stay although a new read no longer lists them (paid or cancelled meanwhile):
 * an entry must neither vanish nor move to another package, nor a confirmation lose its child.
 */
export const heldSubs = (
  all: TransferEntries,
  shown: string | undefined,
): SalesMoneySubscriptionView[] =>
  entriesOf(all)
    .filter((entry) => entry.draft !== null || (entry.booked && entry.sub.id === shown))
    .map((entry) => entry.sub);

/** What the packages beside the one on the screen hold. */
export function besides(
  all: TransferEntries,
  shown: string | undefined,
): { entered: boolean; booked: SalesPaymentView[] } {
  const others = entriesOf(all).filter((entry) => entry.sub.id !== shown);
  return {
    entered: others.some((entry) => entry.draft !== null),
    booked: others.flatMap(({ booked }) => (booked && !booked.seen ? booked.payment : [])),
  };
}
