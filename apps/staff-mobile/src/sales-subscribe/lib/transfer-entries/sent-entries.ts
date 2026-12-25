import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import { bookedEntry, inList } from './transfer-entries';
import type { TransferEntries, TransferEntry, TransferSave } from './transfer-entries.types';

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

/** What the family's other chat sent and was answered: that is told there. */
export const answeredElsewhere = (saves: readonly TransferSave[], phone: string): string[] =>
  saves.flatMap(({ data, variables }) =>
    data && variables && variables.phone !== phone ? data.clientRequestId : [],
  );

/** What another screen booked for the package after this entry was begun. */
export function bookedMeanwhile(
  at: TransferEntry | undefined,
  saves: readonly TransferSave[],
): SalesPaymentView | undefined {
  if (at?.begunOn === undefined) return undefined;
  const { sub, begunOn } = at;
  return saves
    .filter(({ variables }) => variables?.entry.sub.id === sub.id)
    .flatMap(({ data }) => (data && !hasId([data], at) ? data.booking : []))
    .findLast((booking) => !inList(booking, begunOn))?.payment;
}
