import { bookedOtherwise } from '@ab/client-core';
import { dueOf } from '@ab/money';
import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import type { SentTransfer, TransferInput } from './transfer.types';

type Package = SalesMoneySubscriptionView;

/** The package after the form's last transfer: what is booked counts on the sum it went out on. */
function afterTransfer({ input, mark, answer }: SentTransfer): Package {
  const { sub } = input;
  if (!answer) return sub;
  const paid = Number(mark.standing) + answer.amount;
  return { ...sub, paid, due: dueOf(sub, paid) };
}

/**
 * The package on the form. The family lists only packages still owed, and late: a transfer whose
 * answer was lost may have taken it off the list, and one just booked may not be counted there
 * yet, so the form's own transfer speaks for it until the list says more was paid.
 */
export function packageNow(
  listed: Package | undefined,
  last: SentTransfer | undefined,
): Package | undefined {
  const known = last && afterTransfer(last);
  if (!listed || !known) return listed ?? known;
  return known.paid > listed.paid ? known : listed;
}

/** The packages to pick from, with the one on the form as it stands now. */
export function offeredWith(packages: readonly Package[], sub: Package | undefined): Package[] {
  if (!sub) return [...packages];
  const listed = packages.some(({ id }) => id === sub.id);
  const all = listed ? packages : [sub, ...packages];
  return all.map((pkg) => (pkg.id === sub.id ? sub : pkg));
}

/** The server booked another amount than this one: an earlier try's, under the same id. */
export const isOtherAmount = (
  { amount, sub }: Pick<TransferInput, 'amount' | 'sub'>,
  booked: SalesPaymentView,
): boolean => bookedOtherwise({ amount, currency: sub.currency }, booked);

/** What the earlier try booked, once the form's last transfer was answered with it. */
export const bookedEarlier = (last: SentTransfer | undefined): SalesPaymentView | null =>
  last?.answer && isOtherAmount(last.input, last.answer) ? last.answer : null;
