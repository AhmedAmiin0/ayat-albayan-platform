import type { PaidTowards } from './paid-towards.types';

type Sessions = PaidTowards['earningIds'];

const overlap = (one: Sessions, other: Sessions): boolean =>
  one === undefined || other === undefined || one.some((id) => other.includes(id));

/**
 * What a teacher's payment took off the named sessions. Its answer does not say which ones it
 * paid: nothing is taken off when every send of its amount was for other sessions, or when it is
 * voided since.
 */
export function paidTowards({ payment, sends, earningIds }: PaidTowards): number {
  if (payment.voided_at !== null) return 0;
  const shared = sends.some(
    (sent) => sent.amount === payment.amount && overlap(sent.earningIds, earningIds),
  );
  return shared ? payment.amount : 0;
}
