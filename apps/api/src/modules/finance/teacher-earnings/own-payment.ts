import { sameEntry, type TeacherPaymentCreate } from '@ab/money';
import type { PaymentRow } from './earnings.repo';

/** A part payment reaches only the oldest of the sent lessons, so the sent ones may be more. */
const coversOnly = (row: PaymentRow, sent: readonly string[] | undefined): boolean =>
  sent === undefined || row.items.every(({ earning_id }) => sent.includes(earning_id));

/**
 * Whether a booked payment is the one that is sent again. The id is repeated per teacher, so an
 * equal payment of other lessons may bring it as well: a form in doubt says that it may.
 */
export function isOwnPayment(
  row: PaymentRow,
  { inDoubt = false, ...input }: Omit<TeacherPaymentCreate, 'receiptPath'>,
): boolean {
  const { currency, paid_at: paidAt } = row;
  const stands = !inDoubt && row.voided_at === null;
  const isFor = stands && coversOnly(row, input.earningIds);
  return isFor && sameEntry({ ...row, paidAt }, { ...input, currency });
}
